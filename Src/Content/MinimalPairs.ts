// Minimal pair sets for tone and segmental perception training (T2). Characters avoid common polyphones.
import type { ContrastSegment } from "../Domain/Types";

/** A syllable whose characters differ only in tone. Keys are tones 1–4. */
export interface SetTone {
  base: string;
  hanziByTone: Partial<Record<1 | 2 | 3 | 4, string>>;
}

/** Two characters differing in exactly one segmental contrast. */
export interface PairSegment {
  contrast: ContrastSegment;
  a: { hanzi: string; syllable: string };
  b: { hanzi: string; syllable: string };
}

/** Tone minimal sets used for single-syllable tone identification. */
export const setsTone: readonly SetTone[] = [
  { base: "ma", hanziByTone: { 1: "妈", 2: "麻", 3: "马", 4: "骂" } },
  { base: "yi", hanziByTone: { 1: "衣", 2: "姨", 3: "椅", 4: "意" } },
  { base: "shi", hanziByTone: { 1: "诗", 2: "十", 3: "史", 4: "是" } },
  { base: "tang", hanziByTone: { 1: "汤", 2: "糖", 3: "躺", 4: "烫" } },
  { base: "wen", hanziByTone: { 1: "温", 2: "文", 3: "稳", 4: "问" } },
  { base: "tu", hanziByTone: { 1: "秃", 2: "图", 3: "土", 4: "兔" } },
  { base: "ying", hanziByTone: { 1: "英", 2: "营", 3: "影", 4: "硬" } },
  { base: "qi", hanziByTone: { 1: "七", 2: "骑", 3: "起", 4: "气" } },
  { base: "hu", hanziByTone: { 1: "呼", 2: "湖", 3: "虎", 4: "户" } },
  { base: "xiang", hanziByTone: { 1: "香", 2: "详", 3: "想", 4: "向" } },
  { base: "tian", hanziByTone: { 1: "天", 2: "甜", 3: "舔" } },
  { base: "mai", hanziByTone: { 3: "买", 4: "卖" } },
  { base: "shu", hanziByTone: { 1: "书", 3: "鼠", 4: "树" } },
  { base: "yu", hanziByTone: { 2: "鱼", 3: "雨", 4: "玉" } },
];

/** Segmental minimal pairs (same tone wherever possible). */
export const pairsSegment: readonly PairSegment[] = [
  { contrast: "aspiration", a: { hanzi: "爸", syllable: "ba4" }, b: { hanzi: "怕", syllable: "pa4" } },
  { contrast: "aspiration", a: { hanzi: "带", syllable: "dai4" }, b: { hanzi: "太", syllable: "tai4" } },
  { contrast: "aspiration", a: { hanzi: "哥", syllable: "ge1" }, b: { hanzi: "科", syllable: "ke1" } },
  { contrast: "aspiration", a: { hanzi: "早", syllable: "zao3" }, b: { hanzi: "草", syllable: "cao3" } },
  { contrast: "aspiration", a: { hanzi: "知", syllable: "zhi1" }, b: { hanzi: "吃", syllable: "chi1" } },
  { contrast: "aspiration", a: { hanzi: "鸡", syllable: "ji1" }, b: { hanzi: "七", syllable: "qi1" } },
  { contrast: "aspiration", a: { hanzi: "到", syllable: "dao4" }, b: { hanzi: "套", syllable: "tao4" } },
  { contrast: "aspiration", a: { hanzi: "鼓", syllable: "gu3" }, b: { hanzi: "苦", syllable: "ku3" } },
  { contrast: "aspiration", a: { hanzi: "在", syllable: "zai4" }, b: { hanzi: "菜", syllable: "cai4" } },
  { contrast: "aspiration", a: { hanzi: "包", syllable: "bao1" }, b: { hanzi: "抛", syllable: "pao1" } },
  { contrast: "retroflex", a: { hanzi: "四", syllable: "si4" }, b: { hanzi: "是", syllable: "shi4" } },
  { contrast: "retroflex", a: { hanzi: "字", syllable: "zi4" }, b: { hanzi: "志", syllable: "zhi4" } },
  { contrast: "retroflex", a: { hanzi: "次", syllable: "ci4" }, b: { hanzi: "赤", syllable: "chi4" } },
  { contrast: "retroflex", a: { hanzi: "三", syllable: "san1" }, b: { hanzi: "山", syllable: "shan1" } },
  { contrast: "retroflex", a: { hanzi: "早", syllable: "zao3" }, b: { hanzi: "找", syllable: "zhao3" } },
  { contrast: "retroflex", a: { hanzi: "擦", syllable: "ca1" }, b: { hanzi: "插", syllable: "cha1" } },
  { contrast: "retroflex", a: { hanzi: "搜", syllable: "sou1" }, b: { hanzi: "收", syllable: "shou1" } },
  { contrast: "nasal", a: { hanzi: "山", syllable: "shan1" }, b: { hanzi: "伤", syllable: "shang1" } },
  { contrast: "nasal", a: { hanzi: "新", syllable: "xin1" }, b: { hanzi: "星", syllable: "xing1" } },
  { contrast: "nasal", a: { hanzi: "门", syllable: "men2" }, b: { hanzi: "盟", syllable: "meng2" } },
  { contrast: "nasal", a: { hanzi: "饭", syllable: "fan4" }, b: { hanzi: "放", syllable: "fang4" } },
  { contrast: "nasal", a: { hanzi: "金", syllable: "jin1" }, b: { hanzi: "京", syllable: "jing1" } },
  { contrast: "nasal", a: { hanzi: "民", syllable: "min2" }, b: { hanzi: "名", syllable: "ming2" } },
  { contrast: "nasal", a: { hanzi: "船", syllable: "chuan2" }, b: { hanzi: "床", syllable: "chuang2" } },
  { contrast: "nasal", a: { hanzi: "盐", syllable: "yan2" }, b: { hanzi: "羊", syllable: "yang2" } },
  { contrast: "nasal", a: { hanzi: "钱", syllable: "qian2" }, b: { hanzi: "墙", syllable: "qiang2" } },
  { contrast: "umlaut", a: { hanzi: "路", syllable: "lu4" }, b: { hanzi: "绿", syllable: "lv4" } },
  { contrast: "umlaut", a: { hanzi: "努", syllable: "nu3" }, b: { hanzi: "女", syllable: "nv3" } },
  { contrast: "umlaut", a: { hanzi: "炉", syllable: "lu2" }, b: { hanzi: "驴", syllable: "lv2" } },
  { contrast: "umlaut", a: { hanzi: "无", syllable: "wu2" }, b: { hanzi: "鱼", syllable: "yu2" } },
  { contrast: "umlaut", a: { hanzi: "五", syllable: "wu3" }, b: { hanzi: "雨", syllable: "yu3" } },
];
