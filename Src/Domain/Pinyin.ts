// Pinyin utilities: syllable parsing, tone marks, tone sandhi, learner input parsing and scoring.

/** A syllable split into initial, final and tone. */
export interface SyllableParsed {
  initial: string;
  final: string;
  tone: number;
  /** Syllable without tone, e.g. "xue". */
  base: string;
}

/** Score of one syllable in a pinyin answer. */
export interface ScoreSyllable {
  expected: string;
  given: string;
  isSegmentCorrect: boolean;
  isToneCorrect: boolean;
  toneExpected: number;
  toneGiven: number;
}

/** Result of scoring a pinyin answer. */
export interface ScorePinyin {
  isCorrect: boolean;
  isFormatValid: boolean;
  syllables: ScoreSyllable[];
}

const initials = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];

const marksTone: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  v: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

/** Parses a tone-numbered syllable such as "zhong1" ("v" stands for ü, tone 5 = neutral). */
export function parseSyllable(syllable: string): SyllableParsed {
  const match = /^([a-zv]+?)([0-5]?)$/.exec(syllable.toLowerCase());
  const base = match?.[1] ?? syllable;
  const toneRaw = Number.parseInt(match?.[2] ?? "", 10);
  const tone = Number.isNaN(toneRaw) || toneRaw === 0 ? 5 : toneRaw;
  const initial = initials.find((i) => base.startsWith(i) && base.length > i.length) ?? "";
  return { initial, final: base.slice(initial.length), tone, base };
}

/** Converts a tone-numbered syllable to tone-mark notation, e.g. "lv4" -> "lǜ". */
export function convertSyllableToMarks(syllable: string): string {
  const { base, tone } = parseSyllable(syllable);
  if (tone === 5) return base.replace(/v/g, "ü");
  let indexVowel = -1;
  if (base.includes("a")) indexVowel = base.indexOf("a");
  else if (base.includes("e")) indexVowel = base.indexOf("e");
  else if (base.includes("ou")) indexVowel = base.indexOf("o");
  else {
    for (let i = base.length - 1; i >= 0; i--) {
      if ("iouv".includes(base[i] ?? "")) {
        indexVowel = i;
        break;
      }
    }
  }
  if (indexVowel < 0) return base;
  const vowel = base[indexVowel] ?? "";
  const marked = marksTone[vowel]?.[tone - 1] ?? vowel;
  return (base.slice(0, indexVowel) + marked + base.slice(indexVowel + 1)).replace(/v/g, "ü");
}

/** Formats syllables with tone marks, joined without spaces (dictionary style). */
export function formatPinyin(syllables: readonly string[], separator = ""): string {
  return syllables.map(convertSyllableToMarks).join(separator);
}

/** Returns syllables with tone sandhi applied (3-3 -> 2-3, 一 and 不 changes). */
export function applySandhi(syllables: readonly string[], hanzi = ""): string[] {
  const parsed = syllables.map(parseSyllable);
  const chars = Array.from(hanzi);
  const tones = parsed.map((p) => p.tone);
  for (let i = 0; i < parsed.length - 1; i++) {
    const next = parsed[i + 1]?.tone ?? 5;
    const current = parsed[i];
    if (!current) continue;
    if (current.tone === 3 && next === 3) tones[i] = 2;
    if (chars[i] === "一" && current.base === "yi") tones[i] = next === 4 ? 2 : next === 5 ? tones[i]! : 4;
    if (chars[i] === "不" && current.base === "bu" && next === 4) tones[i] = 2;
  }
  return parsed.map((p, i) => `${p.base}${tones[i]}`);
}

/** Returns the tone sequence of syllables, e.g. [2, 2]. */
export function extractTones(syllables: readonly string[]): number[] {
  return syllables.map((s) => parseSyllable(s).tone);
}

const marksToBase: Record<string, [string, number]> = Object.fromEntries(Object.entries(marksTone).flatMap(([vowel, marks]) => marks.map((m, i) => [m, [vowel, i + 1] as [string, number]])));

/** All valid Mandarin syllables without tone ("v" = ü). */
const inventorySyllable = new Set(
  (
    "a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu " +
    "ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu fa fan fang fei fen feng fo fou fu " +
    "da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo " +
    "na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve " +
    "ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo " +
    "ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun " +
    "qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun " +
    "zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo " +
    "sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo ran rang rao re ren reng ri rong rou ru ruan rui run ruo " +
    "za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo sa sai san sang sao se sen seng si song sou su suan sui sun suo " +
    "ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun wa wai wan wang wei wen weng wo wu e ei en eng er o ou"
  ).split(" "),
);

/** Returns true if the toneless syllable exists in Mandarin. */
export function isSyllableValid(base: string): boolean {
  return inventorySyllable.has(base);
}

/** Segments a run of letters (with optional per-letter tone marks) into syllables, minimizing the syllable count. */
function segmentLetters(letters: string[], tonesMark: number[]): { base: string; tone: number }[] | null {
  const count = letters.length;
  const best: ({ cost: number; previous: number } | null)[] = Array.from({ length: count + 1 }, () => null);
  best[0] = { cost: 0, previous: -1 };
  for (let end = 1; end <= count; end++) {
    for (let start = Math.max(0, end - 6); start < end; start++) {
      const before = best[start];
      if (!before) continue;
      const base = letters.slice(start, end).join("");
      if (!inventorySyllable.has(base)) continue;
      if (tonesMark.slice(start, end).filter((t) => t > 0).length > 1) continue;
      const current = best[end];
      if (!current || before.cost + 1 < current.cost) best[end] = { cost: before.cost + 1, previous: start };
    }
  }
  if (!best[count]) return null;
  const result: { base: string; tone: number }[] = [];
  for (let end = count; end > 0;) {
    const start = best[end]?.previous ?? 0;
    result.unshift({ base: letters.slice(start, end).join(""), tone: tonesMark.slice(start, end).find((t) => t > 0) ?? 0 });
    end = start;
  }
  return result;
}

/** Parses free learner input ("xue2xi2", "xué xí", "lu:4") into tone-numbered syllables. Untoned syllables get tone 5. */
export function parseInputPinyin(input: string): string[] {
  const text = input.trim().toLowerCase().normalize("NFC").replace(/u:/g, "v").replace(/ü/g, "v");
  const syllables: string[] = [];
  // Chunks end at separators or tone digits; a digit applies to the last syllable of its chunk.
  for (const match of text.matchAll(/([^\s',.0-5]+)([0-5]?)/g)) {
    const letters: string[] = [];
    const tonesMark: number[] = [];
    for (const char of Array.from(match[1] ?? "")) {
      const mark = marksToBase[char];
      letters.push(mark ? mark[0] : char);
      tonesMark.push(mark ? mark[1] : 0);
    }
    const digit = match[2] ? Number.parseInt(match[2], 10) : 0;
    const segments = segmentLetters(letters, tonesMark) ?? [{ base: letters.join(""), tone: tonesMark.find((t) => t > 0) ?? 0 }];
    segments.forEach((segment, i) => {
      const isLast = i === segments.length - 1;
      const tone = segment.tone > 0 ? segment.tone : isLast && digit > 0 ? digit : 5;
      syllables.push(`${segment.base}${tone}`);
    });
  }
  return syllables;
}

/** Normalizes a syllable base so that "ju"/"yu" spellings compare as ü. */
export function normalizeBase(base: string): string {
  return base.replace(/^([jqxy])u/, "$1v");
}

/** Scores learner pinyin input against expected syllables; dictionary and sandhi forms are both accepted. */
export function scorePinyin(expected: readonly string[], input: string, hanzi = ""): ScorePinyin {
  const given = parseInputPinyin(input);
  const realized = applySandhi(expected, hanzi);
  const isFormatValid = given.length === expected.length;
  const syllables: ScoreSyllable[] = expected.map((exp, i) => {
    const e = parseSyllable(exp);
    const r = parseSyllable(realized[i] ?? exp);
    const g = parseSyllable(given[i] ?? "");
    const isSegmentCorrect = normalizeBase(g.base) === normalizeBase(e.base);
    const isToneCorrect = g.tone === e.tone || g.tone === r.tone;
    return { expected: exp, given: given[i] ?? "", isSegmentCorrect, isToneCorrect, toneExpected: e.tone, toneGiven: given[i] ? g.tone : 0 };
  });
  return { isCorrect: isFormatValid && syllables.every((s) => s.isSegmentCorrect && s.isToneCorrect), isFormatValid, syllables };
}
