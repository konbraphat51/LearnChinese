// Learner model rebuilt by replaying the response event log: edge memory states, support levels, confusion statistics and grammar mastery.
import type { Card } from "ts-fsrs";
import type { CatalogContent } from "../Content/CatalogContent";
import { CounterContrast, MatrixConfusionTone } from "./MatrixConfusion";
import { normalizeBase, parseSyllable } from "./Pinyin";
import { listContrastsSyllable } from "./Phonology";
import { convertOutcomeToRating, type KindSchedule, type SchedulerEdge } from "./SchedulerEdge";
import type { ClassHomograph, ContrastSegment, EventResponse, KindEdge, LevelSupport, TypeTask } from "./Types";
import { contrastsSegment } from "./Types";

/** Memory and scaffolding state of one skill edge (or grammar point). */
export interface StateSkill {
  card: Card | null;
  level: LevelSupport;
  streakCorrect: number;
  streakWrong: number;
  countReviews: number;
  countCorrect: number;
  lastTimestamp: number | null;
}

/** State of one word skill edge. */
export interface StateEdge extends StateSkill {
  id: string;
  wordId: string;
  kind: KindEdge;
  isEnabled: boolean;
  /** True when the skill is treated as already known (E5 of same-form words). */
  isKnown: boolean;
}

/** State of one grammar point. */
export interface StateGrammar extends StateSkill {
  grammarId: string;
  keysSeen: Set<string>;
  streakNovelCorrect: number;
  isMastered: boolean;
}

/** One answer in an assessment run (diagnosis or later test). */
export interface ItemAssessment {
  wordId: string;
  modality: "audio" | "kanji";
  isCorrect: boolean;
  homographClass: ClassHomograph;
}

/** A diagnosis or assessment run grouped by session. */
export interface RecordAssessment {
  sessionId: string;
  phase: "diagnosis" | "assessment";
  timestamp: number;
  items: ItemAssessment[];
}

/** Number of consecutive novel-sentence successes required for grammar mastery. */
export const thresholdMasteryGrammar = 4;

/** Returns the id of a word edge. */
export function createIdEdge(wordId: string, kind: KindEdge): string {
  return `${wordId}|${kind}`;
}

/** Learner state derived entirely from response events. */
export class ModelLearner {
  readonly edges = new Map<string, StateEdge>();
  readonly wordsIntroduced = new Map<string, number>();
  readonly grammar = new Map<string, StateGrammar>();
  readonly tonePerception = new MatrixConfusionTone();
  readonly toneProduction = new MatrixConfusionTone();
  readonly segmentPerception = new CounterContrast();
  readonly segmentProduction = new CounterContrast();
  readonly assessments = new Map<string, RecordAssessment>();
  readonly latencies = new Map<TypeTask, number[]>();
  countEvents = 0;
  countHardFormats = 0;

  /** Creates an empty model. */
  constructor(
    private readonly catalog: CatalogContent,
    private readonly scheduler: SchedulerEdge,
  ) {}

  /** Rebuilds a model from the full event log (events are sorted by timestamp first). */
  static rebuild(events: readonly EventResponse[], catalog: CatalogContent, scheduler: SchedulerEdge): ModelLearner {
    const model = new ModelLearner(catalog, scheduler);
    for (const event of [...events].sort((a, b) => a.timestamp - b.timestamp)) model.applyEvent(event);
    return model;
  }

  /** True once a diagnosis run exists. */
  get isDiagnosed(): boolean {
    return [...this.assessments.values()].some((a) => a.phase === "diagnosis");
  }

  /** Updates the state with one event. */
  applyEvent(event: EventResponse): void {
    this.countEvents += 1;
    if (event.correct !== null && (event.taskType === "T1" || event.taskType === "T3" || event.taskType === "T2_WORD" || event.taskType === "T6")) this.countHardFormats += 1;
    switch (event.taskType) {
      case "INTRO":
        this.introduceWord(event.itemId, event.timestamp);
        break;
      case "GRAMMAR_INFO":
        this.ensureGrammar(event.itemId);
        break;
      case "ASSESS_AUDIO":
      case "ASSESS_KANJI":
        this.applyAssessment(event);
        break;
      case "T1": {
        const edge = this.reviewEdge(event, "E1");
        if (edge && event.correct) this.enableEdge(event.itemId, "E2", event.timestamp);
        break;
      }
      case "T2_WORD":
        this.addTonesPerception(event.expected, event.response);
        if (this.getEdge(event.itemId, "E3")?.isEnabled) this.reviewEdge(event, "E3");
        break;
      case "T2_TONE":
        this.tonePerception.addObservation(Number(event.expected), Number(event.response));
        break;
      case "T2_SEGMENT": {
        const contrast = event.itemId.split(":")[1] as ContrastSegment;
        if (contrastsSegment.includes(contrast) && event.correct !== null) this.segmentPerception.addTrial(contrast, event.correct);
        break;
      }
      case "T3":
        this.addProduction(event.expected, event.response);
        this.reviewEdge(event, "E2");
        break;
      case "T6":
        this.reviewGrammar(event);
        break;
    }
    if (event.correct !== null && event.latencyMs > 0) {
      const list = this.latencies.get(event.taskType) ?? [];
      list.push(event.latencyMs);
      this.latencies.set(event.taskType, list);
    }
  }

  /** Returns a word edge state if it exists. */
  getEdge(wordId: string, kind: KindEdge): StateEdge | undefined {
    return this.edges.get(createIdEdge(wordId, kind));
  }

  /** Median latency for a task type, or null with fewer than 5 samples. */
  measureLatencyMedian(taskType: TypeTask): number | null {
    const list = this.latencies.get(taskType) ?? [];
    if (list.length < 5) return null;
    const sorted = [...list].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? null;
  }

  /** Number of words introduced at or after the given timestamp. */
  countIntroducedSince(timestamp: number): number {
    return [...this.wordsIntroduced.values()].filter((t) => t >= timestamp).length;
  }

  /** Enabled edges with a card due at or before `now` (only kinds that have practice tasks). */
  listEdgesDue(now: number, kinds: readonly KindEdge[] = ["E1", "E2", "E3"]): StateEdge[] {
    return [...this.edges.values()].filter((e) => e.isEnabled && e.card && kinds.includes(e.kind) && e.card.due.getTime() <= now);
  }

  /** Retrievability of a skill at time `now` (0 when never reviewed). */
  measureRetrievability(kind: KindSchedule, state: StateSkill, now: number): number {
    return state.card ? this.scheduler.measureRetrievability(kind, state.card, now) : 0;
  }

  /** Days since the last review of an edge, or null if never reviewed. */
  measureDaysElapsed(state: StateSkill | undefined, now: number): number | null {
    if (!state?.lastTimestamp) return null;
    return (now - state.lastTimestamp) / 86_400_000;
  }

  private introduceWord(wordId: string, timestamp: number): void {
    const word = this.catalog.findWord(wordId);
    if (!word || this.wordsIntroduced.has(wordId)) return;
    this.wordsIntroduced.set(wordId, timestamp);
    this.enableEdge(wordId, "E1", timestamp);
    this.enableEdge(wordId, "E3", timestamp);
    // E4 (form→sound) for homographs and polyphones; E6 (usage) for non-identical homographs. No MVP task yet.
    if (word.homographClass !== "none" || word.isPolyphone) this.ensureEdge(wordId, "E4").isEnabled = true;
    if (word.homographClass === "similar" || word.homographClass === "different" || word.homographClass === "posMismatch") this.ensureEdge(wordId, "E6").isEnabled = true;
    const e5 = this.ensureEdge(wordId, "E5");
    if (e5.countReviews === 0) e5.isKnown = word.homographClass === "same";
  }

  private ensureEdge(wordId: string, kind: KindEdge): StateEdge {
    const id = createIdEdge(wordId, kind);
    let edge = this.edges.get(id);
    if (!edge) {
      edge = { id, wordId, kind, isEnabled: false, isKnown: false, card: null, level: 1, streakCorrect: 0, streakWrong: 0, countReviews: 0, countCorrect: 0, lastTimestamp: null };
      this.edges.set(id, edge);
    }
    return edge;
  }

  private enableEdge(wordId: string, kind: KindEdge, timestamp: number): StateEdge {
    const edge = this.ensureEdge(wordId, kind);
    if (!edge.isEnabled) {
      edge.isEnabled = true;
      edge.card ??= this.scheduler.createCard(timestamp);
    }
    return edge;
  }

  private ensureGrammar(grammarId: string): StateGrammar {
    let state = this.grammar.get(grammarId);
    if (!state) {
      state = { grammarId, card: null, level: 0, streakCorrect: 0, streakWrong: 0, countReviews: 0, countCorrect: 0, lastTimestamp: null, keysSeen: new Set(), streakNovelCorrect: 0, isMastered: false };
      this.grammar.set(grammarId, state);
    }
    return state;
  }

  private reviewSkill(kind: KindSchedule, state: StateSkill, event: EventResponse, levelMin: LevelSupport): void {
    if (event.correct === null) return;
    const card = state.card ?? this.scheduler.createCard(event.timestamp);
    const rating = convertOutcomeToRating({
      isCorrect: event.correct,
      supportsUsed: event.supportsUsed,
      replays: event.replays,
      latencyMs: event.latencyMs,
      latencyMedianMs: this.measureLatencyMedian(event.taskType),
      isScaffolded: event.supportLevel <= 1,
    });
    state.card = this.scheduler.reviewCard(kind, card, event.timestamp, rating);
    state.countReviews += 1;
    if (event.correct) state.countCorrect += 1;
    this.updateLevel(state, event, levelMin);
    state.lastTimestamp = event.timestamp;
  }

  /** Raises the support level after 2 unaided successes and lowers it after 2 failures (L4 requires a delay of 1+ day). */
  private updateLevel(state: StateSkill, event: EventResponse, levelMin: LevelSupport): void {
    if (event.correct && event.supportsUsed.length === 0) {
      state.streakCorrect += 1;
      state.streakWrong = 0;
      const isDelayed = (event.elapsedDays ?? 0) >= 1;
      if (state.streakCorrect >= 2 && state.level < 4 && (state.level < 3 || isDelayed)) {
        state.level = (state.level + 1) as LevelSupport;
        state.streakCorrect = 0;
      }
    } else if (!event.correct) {
      state.streakWrong += 1;
      state.streakCorrect = 0;
      if (state.streakWrong >= 2 && state.level > levelMin) {
        state.level = (state.level - 1) as LevelSupport;
        state.streakWrong = 0;
      }
    }
  }

  private reviewEdge(event: EventResponse, kind: KindEdge): StateEdge | undefined {
    const edge = this.getEdge(event.itemId, kind);
    if (!edge?.isEnabled) return undefined;
    this.reviewSkill(kind, edge, event, 1);
    return edge;
  }

  private reviewGrammar(event: EventResponse): void {
    const grammarId = event.edge === "grammar" ? (event.itemId.split("#")[0] ?? "") : "";
    if (!grammarId) return;
    const state = this.ensureGrammar(grammarId);
    if (event.phase !== "diagnosis") this.reviewSkill("grammar", state, event, 0);
    const keySentence = event.itemId.split("#")[1] ?? "";
    // Mastery: consecutive unaided successes on unseen sentences during practice (diagnosis does not count).
    const isCountable = event.phase !== "diagnosis" && event.supportsUsed.length === 0;
    if (event.correct && event.novelty === "novel" && isCountable) state.streakNovelCorrect += 1;
    else if (event.correct === false) state.streakNovelCorrect = 0;
    if (state.streakNovelCorrect >= thresholdMasteryGrammar) state.isMastered = true;
    state.keysSeen.add(keySentence);
  }

  private applyAssessment(event: EventResponse): void {
    const word = this.catalog.findWord(event.itemId);
    if (!word || event.correct === null) return;
    const phase = event.phase === "diagnosis" ? "diagnosis" : "assessment";
    const record = this.assessments.get(event.sessionId) ?? { sessionId: event.sessionId, phase, timestamp: event.timestamp, items: [] };
    record.items.push({ wordId: word.id, modality: event.taskType === "ASSESS_AUDIO" ? "audio" : "kanji", isCorrect: event.correct, homographClass: word.homographClass });
    this.assessments.set(event.sessionId, record);
    if (phase !== "diagnosis") return;
    // Diagnosis sets initial states: recognized-by-sound words start as introduced with a short first interval.
    if (event.taskType === "ASSESS_AUDIO" && event.correct) {
      this.introduceWord(word.id, event.timestamp);
      const e1 = this.ensureEdge(word.id, "E1");
      this.reviewSkill("E1", e1, { ...event, supportLevel: 1 }, 1);
      e1.level = 2;
      this.enableEdge(word.id, "E2", event.timestamp);
    }
    if (event.taskType === "ASSESS_KANJI") {
      const e5 = this.ensureEdge(word.id, "E5");
      e5.isKnown = event.correct;
      e5.countReviews += 1;
    }
  }

  private addTonesPerception(expected: string, response: string): void {
    const tonesExpected = expected.split("-").map(Number);
    const tonesGiven = response.split("-").map(Number);
    tonesExpected.forEach((t, i) => this.tonePerception.addObservation(t, tonesGiven[i] ?? 0));
  }

  private addProduction(expected: string, response: string): void {
    const syllablesExpected = expected.split(" ").filter((s) => s);
    const syllablesGiven = response.split(" ").filter((s) => s);
    if (syllablesExpected.length !== syllablesGiven.length) return;
    syllablesExpected.forEach((exp, i) => {
      const e = parseSyllable(exp);
      const g = parseSyllable(syllablesGiven[i] ?? "");
      const isSegmentCorrect = normalizeBase(e.base) === normalizeBase(g.base);
      if (isSegmentCorrect && e.tone !== 5) this.toneProduction.addObservation(e.tone, g.tone);
      for (const contrast of listContrastsSyllable(exp)) this.segmentProduction.addTrial(contrast, isSegmentCorrect);
    });
  }
}
