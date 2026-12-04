// Builds Src/Content/Words.json by merging hand-written annotations with the vendored HSK 3.0 list (pinyin, level, POS).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ClassHomograph, Word } from "../Src/Domain/Types";
import { classesHomograph } from "../Src/Domain/Types";

/** One HSK row reduced to the fields this script needs. */
interface RowHsk {
  simplified: string;
  traditional: string;
  syllables: string[];
  level: string;
  pos: string;
}

const pathRoot = resolve(import.meta.dirname, "..");
const pathAnnotations = resolve(pathRoot, "Content/WordAnnotations.psv");
const pathHsk = resolve(pathRoot, "Content/Vendor/Hsk30.csv");
const pathOutput = resolve(pathRoot, "Src/Content/Words.json");

/** Characters with more than one common reading (used to flag polyphone words for E4). */
const charsPolyphone = new Set(Array.from("便觉好看地教行得少大长还着了都为和重只种差乐数空发间量调当相要正分中处"));

/** Parses one CSV line with RFC 4180 quoting. */
function parseLineCsv(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let isQuoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (isQuoted) {
      if (char === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        isQuoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      isQuoted = true;
    } else if (char === ",") {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
}

/** Extracts tone-numbered syllables from a CC-CEDICT entry such as "學習|学习[xue2 xi2]". */
function extractSyllablesCedict(cedict: string): string[] {
  const match = /\[([^\]]+)\]/.exec(cedict);
  if (!match?.[1]) return [];
  return match[1]
    .toLowerCase()
    .replace(/u:/g, "v")
    .split(/\s+/)
    .filter((s) => s.length > 0);
}

/** Converts an HSK level label to a sortable number. */
function rankLevel(level: string): number {
  return Number.parseInt(level, 10) || 99;
}

/** Loads all HSK rows, indexed by simplified form (including variants). */
function loadRowsHsk(): Map<string, RowHsk[]> {
  const lines = readFileSync(pathHsk, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.length > 0);
  const header = parseLineCsv(lines[0] ?? "");
  const index = (name: string): number => header.indexOf(name);
  const rows = new Map<string, RowHsk[]>();
  const add = (row: RowHsk): void => {
    const list = rows.get(row.simplified) ?? [];
    list.push(row);
    rows.set(row.simplified, list);
  };
  for (const line of lines.slice(1)) {
    const f = parseLineCsv(line);
    const simplified = (f[index("Simplified")] ?? "").split("|")[0] ?? "";
    const traditional = (f[index("Traditional")] ?? "").split("|")[0] ?? "";
    const level = f[index("Level")] ?? "";
    add({ simplified, traditional, syllables: extractSyllablesCedict(f[index("CEDICT")] ?? ""), level, pos: f[index("POS")] ?? "" });
    const variants = f[index("Variants")] ?? "";
    if (variants.startsWith("[")) {
      for (const v of JSON.parse(variants) as { Simplified: string; Traditional: string; POS: string; CEDICT: string }[]) {
        add({ simplified: v.Simplified, traditional: v.Traditional, syllables: extractSyllablesCedict(v.CEDICT), level, pos: v.POS });
      }
    }
  }
  return rows;
}

/** Builds the word list and validates annotations. */
function buildWords(): Word[] {
  const rowsHsk = loadRowsHsk();
  const words: Word[] = [];
  const emojisSeen = new Map<string, string>();
  const errors: string[] = [];
  const lines = readFileSync(pathAnnotations, "utf8").split(/\r?\n/);
  for (const line of lines) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    const [hanzi = "", japaneseForm = "", classRaw = "", emoji = "", meaningJa = "", meaningEn = "", noteJa = "", noteEn = "", pinyinOverride = ""] = line.split("|");
    if (!classesHomograph.includes(classRaw as ClassHomograph)) errors.push(`${hanzi}: invalid class ${classRaw}`);
    const candidates = [...(rowsHsk.get(hanzi) ?? [])].sort((a, b) => rankLevel(a.level) - rankLevel(b.level));
    const row = candidates[0];
    if (!row) {
      errors.push(`${hanzi}: not found in HSK list`);
      continue;
    }
    const syllables = pinyinOverride ? pinyinOverride.split(" ") : row.syllables;
    if (syllables.length !== Array.from(hanzi).length) errors.push(`${hanzi}: syllable count mismatch ${syllables.join(" ")}`);
    const emojiOwner = emojisSeen.get(emoji);
    if (emojiOwner) errors.push(`${hanzi}: emoji ${emoji} already used by ${emojiOwner}`);
    emojisSeen.set(emoji, hanzi);
    words.push({
      id: `w:${hanzi}`,
      hanzi,
      traditional: row.traditional,
      japaneseForm,
      syllables,
      hskLevel: row.level,
      pos: row.pos,
      homographClass: classRaw as ClassHomograph,
      emoji,
      meaningJa,
      meaningEn,
      noteJa,
      noteEn,
      isPolyphone: Array.from(hanzi).some((c) => charsPolyphone.has(c)),
    });
  }
  if (errors.length > 0) {
    throw new Error(`Word annotation errors:\n${errors.join("\n")}`);
  }
  return words.sort((a, b) => rankLevel(a.hskLevel) - rankLevel(b.hskLevel));
}

const words = buildWords();
writeFileSync(pathOutput, `${JSON.stringify(words, null, 2)}\n`);
console.log(`Wrote ${words.length} words to ${pathOutput}`);
