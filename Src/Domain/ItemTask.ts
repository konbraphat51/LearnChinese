// Concrete, renderable task items produced by the task builder and consumed by UI components.
import type { FrameRole } from "../Content/GrammarPoints";
import type { ContrastSegment, KindEdge, LevelSupport, PhaseSession, TagError, TypeTask } from "./Types";

/** Which voice slot to use; the speech player maps slots to concrete voices. */
export type SlotSpeaker = "trained" | "alternate" | "heldout";

/** Fields common to all items. */
export interface ItemBase {
  key: string;
  taskType: TypeTask;
  phase: PhaseSession;
  itemId: string;
  edge: KindEdge | "grammar" | "phonology" | "";
  supportLevel: LevelSupport;
  slotSpeaker: SlotSpeaker;
  speed: number;
  novelty: "trained" | "novel";
  attemptNo: number;
  isAssessment: boolean;
}

/** A picture option standing for a word meaning. */
export interface OptionPicture {
  wordId: string;
  emoji: string;
  meaningJa: string;
  meaningEn: string;
  syllables: string[];
}

/** T1 / assessment: audio or kanji stimulus, choose the picture. */
export interface ItemPictureChoice extends ItemBase {
  kind: "pictureChoice";
  wordId: string;
  stimulus: "audio" | "kanji";
  audioText: string;
  hanzi: string;
  syllables: string[];
  options: OptionPicture[];
  showPinyin: boolean;
}

/** T2 (single syllable): identify the tone. */
export interface ItemToneChoice extends ItemBase {
  kind: "toneChoice";
  audioText: string;
  base: string;
  tones: number[];
  answer: number;
}

/** T2 (word): identify the tone sequence of a word. */
export interface ItemToneSequenceChoice extends ItemBase {
  kind: "toneSequenceChoice";
  wordId: string;
  audioText: string;
  syllables: string[];
  /** Options as "2-3" strings. */
  options: string[];
  /** All accepted answers (dictionary and sandhi forms). */
  answers: string[];
  showToneless: boolean;
}

/** T2 (segment): identify which of two syllables was heard. */
export interface ItemSegmentChoice extends ItemBase {
  kind: "segmentChoice";
  contrast: ContrastSegment;
  audioText: string;
  options: { syllable: string; hanzi: string }[];
  answer: string;
}

/** T3: produce pinyin with tones from meaning. */
export interface ItemPinyinInput extends ItemBase {
  kind: "pinyinInput";
  wordId: string;
  emoji: string;
  meaningJa: string;
  meaningEn: string;
  hanzi: string;
  syllables: string[];
}

/** A role diagram: role 1 and role 2 participant ids. */
export interface DiagramRole {
  frame: FrameRole;
  idFirst: string;
  idSecond: string;
  icon: string;
  labelJa: string;
  labelEn: string;
}

/** T6: listen to/read a sentence and choose the matching role diagram. */
export interface ItemRoleChoice extends ItemBase {
  kind: "roleChoice";
  grammarId: string;
  keySentence: string;
  hanzi: string;
  pinyin: string;
  ja: string;
  en: string;
  options: DiagramRole[];
  answerIndex: number;
  showHanzi: boolean;
  showPinyin: boolean;
}

/** New word presentation (audio first, no hanzi). */
export interface ItemIntro extends ItemBase {
  kind: "intro";
  wordId: string;
}

/** Short explicit grammar explanation. */
export interface ItemGrammarInfo extends ItemBase {
  kind: "grammarInfo";
  grammarId: string;
}

/** Any task item. */
export type ItemTask = ItemPictureChoice | ItemToneChoice | ItemToneSequenceChoice | ItemSegmentChoice | ItemPinyinInput | ItemRoleChoice | ItemIntro | ItemGrammarInfo;

/** What a task component reports back when the learner answers. */
export interface ResultTask {
  response: string;
  expected: string;
  correct: boolean | null;
  latencyMs: number;
  replays: number;
  supportsUsed: string[];
  optionsShown: string[];
  errorTag: TagError;
  speakerId: string;
}

/** What a task component emits when the learner answers. */
export interface PayloadAnswer {
  answer: string;
  replays: number;
  supportsUsed: string[];
  speakerId: string;
}
