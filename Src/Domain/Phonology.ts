// Phonological contrast classification and sound-similarity distance between syllables and words.
import type { ContrastSegment, TagError } from "./Types";
import { normalizeBase, parseSyllable } from "./Pinyin";

/** Pairs of initials that differ only in aspiration. */
const pairsAspiration: readonly [string, string][] = [
  ["b", "p"],
  ["d", "t"],
  ["g", "k"],
  ["z", "c"],
  ["zh", "ch"],
  ["j", "q"],
];

/** Pairs of initials that differ only in retroflexion. */
const pairsRetroflex: readonly [string, string][] = [
  ["z", "zh"],
  ["c", "ch"],
  ["s", "sh"],
];

/** Pairs of finals that differ only in the nasal coda. */
const pairsNasal: readonly [string, string][] = [
  ["an", "ang"],
  ["en", "eng"],
  ["in", "ing"],
  ["ian", "iang"],
  ["uan", "uang"],
];

/** Splits a syllable into comparable (initial, final) with ü and zero-initial spellings normalized. */
function decomposeSyllable(syllable: string): { initial: string; final: string; tone: number } {
  const parsed = parseSyllable(syllable);
  let base = normalizeBase(parsed.base);
  // Normalize zero-initial spellings: yi->i, ya->ia, wu->u, wa->ua, yv->v.
  base = base.replace(/^yv/, "v").replace(/^yi/, "i").replace(/^y/, "i").replace(/^wu/, "u").replace(/^w/, "u");
  const reparsed = parseSyllable(`${base}1`);
  const initial = parsed.initial === "y" || parsed.initial === "w" ? "" : reparsed.initial;
  const final = base.slice(initial.length);
  return { initial, final, tone: parsed.tone };
}

/** Returns true if (a, b) or (b, a) is in the list. */
function containsPair(list: readonly [string, string][], a: string, b: string): boolean {
  return list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/** Classifies the segmental contrast between two syllables (ignoring tone), or null if segments are equal. */
export function classifyContrastSegment(a: string, b: string): ContrastSegment | "other" | null {
  const x = decomposeSyllable(a);
  const y = decomposeSyllable(b);
  const isInitialSame = x.initial === y.initial;
  const isFinalSame = x.final === y.final;
  if (isInitialSame && isFinalSame) return null;
  if (isFinalSame && containsPair(pairsAspiration, x.initial, y.initial)) return "aspiration";
  if (isFinalSame && containsPair(pairsRetroflex, x.initial, y.initial)) return "retroflex";
  if (isInitialSame && containsPair(pairsNasal, x.final, y.final)) return "nasal";
  if (isInitialSame && containsPair([["u", "v"]], x.final, y.final)) return "umlaut";
  return "other";
}

/** Distance between two syllables: small values mean easily confused sounds. */
export function measureDistanceSyllable(a: string, b: string): number {
  const x = decomposeSyllable(a);
  const y = decomposeSyllable(b);
  let distance = 0;
  if (x.tone !== y.tone) distance += (x.tone === 2 && y.tone === 3) || (x.tone === 3 && y.tone === 2) ? 0.6 : 1;
  const contrast = classifyContrastSegment(a, b);
  if (contrast === "other") {
    distance += (x.initial !== y.initial ? 2 : 0) + (x.final !== y.final ? 2.5 : 0);
  } else if (contrast !== null) {
    distance += 1;
  }
  return distance;
}

/** Distance between two words given as syllable lists; unequal lengths are penalized. */
export function measureDistanceWord(a: readonly string[], b: readonly string[]): number {
  const length = Math.min(a.length, b.length);
  let distance = Math.abs(a.length - b.length) * 3;
  for (let i = 0; i < length; i++) distance += measureDistanceSyllable(a[i] ?? "", b[i] ?? "");
  return distance;
}

/** Tags the error of choosing `chosen` when `target` was correct, based on the first differing syllable. */
export function tagErrorSound(target: readonly string[], chosen: readonly string[]): TagError {
  if (target.length !== chosen.length) return "lexical";
  let tag: TagError = "";
  for (let i = 0; i < target.length; i++) {
    const t = target[i] ?? "";
    const c = chosen[i] ?? "";
    const contrast = classifyContrastSegment(t, c);
    if (contrast === "other") return "lexical";
    if (contrast !== null && tag === "") tag = `segment:${contrast}`;
    if (contrast === null && parseSyllable(t).tone !== parseSyllable(c).tone && tag === "") tag = "tone";
  }
  return tag === "" ? "lexical" : tag;
}

/** Lists the contrasts a syllable can be confused in (used for production statistics). */
export function listContrastsSyllable(syllable: string): ContrastSegment[] {
  const { initial, final } = decomposeSyllable(syllable);
  const contrasts: ContrastSegment[] = [];
  if (pairsAspiration.some(([a, b]) => a === initial || b === initial)) contrasts.push("aspiration");
  if (pairsRetroflex.some(([a, b]) => a === initial || b === initial)) contrasts.push("retroflex");
  if (pairsNasal.some(([a, b]) => a === final || b === final)) contrasts.push("nasal");
  if ((final === "u" || final === "v") && (initial === "l" || initial === "n" || initial === "")) contrasts.push("umlaut");
  return contrasts;
}
