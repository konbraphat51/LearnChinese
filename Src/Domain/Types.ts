// Core domain types shared by content, learner model, scheduler and UI.

/** Japanese–Chinese homograph class of a word (日中同形分類). */
export type ClassHomograph = "same" | "similar" | "different" | "posMismatch" | "none";

/** All homograph classes in display order. */
export const classesHomograph: readonly ClassHomograph[] = ["same", "similar", "different", "posMismatch", "none"];

/** A vocabulary item with its Japanese contrastive annotations. */
export interface Word {
  id: string;
  hanzi: string;
  traditional: string;
  japaneseForm: string;
  /** Tone-numbered pinyin syllables in dictionary form, e.g. ["xue2", "xi2"]. */
  syllables: string[];
  hskLevel: string;
  pos: string;
  homographClass: ClassHomograph;
  emoji: string;
  meaningJa: string;
  meaningEn: string;
  noteJa: string;
  noteEn: string;
  isPolyphone: boolean;
}

/** Skill edges of a word (design spec: E1–E6). */
export type KindEdge = "E1" | "E2" | "E3" | "E4" | "E5" | "E6";

/** All edge kinds. */
export const kindsEdge: readonly KindEdge[] = ["E1", "E2", "E3", "E4", "E5", "E6"];

/** Task types implemented by the task engine. */
export type TypeTask = "INTRO" | "T1" | "T2_TONE" | "T2_SEGMENT" | "T2_WORD" | "T3" | "T6" | "GRAMMAR_INFO" | "ASSESS_AUDIO" | "ASSESS_KANJI";

/** Phase of the session in which an event was produced. */
export type PhaseSession = "diagnosis" | "warmup" | "review" | "new" | "grammar" | "transfer" | "assessment";

/** Error taxonomy used for analysis. */
export type TagError = "" | "tone" | "segment:aspiration" | "segment:retroflex" | "segment:nasal" | "segment:umlaut" | "segment:other" | "lexical" | "syntax" | "format";

/** Phonological contrast categories trained in perception tasks. */
export type ContrastSegment = "aspiration" | "retroflex" | "nasal" | "umlaut";

/** All segmental contrasts. */
export const contrastsSegment: readonly ContrastSegment[] = ["aspiration", "retroflex", "nasal", "umlaut"];

/** Support (scaffolding) level L0–L4. */
export type LevelSupport = 0 | 1 | 2 | 3 | 4;

/** A single logged response (design spec: response event schema). Source of truth for all learner state. */
export interface EventResponse {
  id?: number;
  learnerId: string;
  sessionId: string;
  timestamp: number;
  taskType: TypeTask;
  phase: PhaseSession;
  itemId: string;
  edge: KindEdge | "grammar" | "phonology" | "";
  stimulusModality: string;
  responseMode: "choice" | "pinyin" | "none";
  optionsShown: string[];
  supportsUsed: string[];
  supportLevel: LevelSupport;
  speakerId: string;
  speed: number;
  replays: number;
  attemptNo: number;
  latencyMs: number;
  response: string;
  expected: string;
  correct: boolean | null;
  errorTag: TagError;
  novelty: "trained" | "novel";
  elapsedDays: number | null;
  condition: string;
  isAssessment: boolean;
  audioRef: string;
  f0Ref: string;
  contentVersion: string;
}
