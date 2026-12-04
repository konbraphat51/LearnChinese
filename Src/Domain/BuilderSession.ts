// Plans a practice session: perception warm-up, mixed reviews and new words, grammar block and transfer checks.
import type { CatalogContent } from "../Content/CatalogContent";
import { BuilderTask } from "./BuilderTask";
import type { ItemTask } from "./ItemTask";
import type { ModelLearner, StateEdge } from "./ModelLearner";
import { pickWeighted, shuffleArray, type SourceRandom } from "./Random";
import type { ClassHomograph, ContrastSegment, LevelSupport, Word } from "./Types";
import { classesHomograph, contrastsSegment } from "./Types";

/** Learner-adjustable session settings. */
export interface SettingsSession {
  newPerDay: number;
  reviewsMax: number;
}

/** Default settings. */
export const settingsSessionDefault: SettingsSession = { newPerDay: 8, reviewsMax: 16 };

/** Orders words for introduction: by HSK level, then round-robin over homograph classes so false friends and non-homographs are mixed in early. */
export function orderCurriculum(words: readonly Word[]): Word[] {
  const levels = [...new Set(words.map((w) => w.hskLevel))].sort((a, b) => (Number.parseInt(a, 10) || 99) - (Number.parseInt(b, 10) || 99));
  const ordered: Word[] = [];
  for (const level of levels) {
    const queues = new Map<ClassHomograph, Word[]>(classesHomograph.map((c) => [c, words.filter((w) => w.hskLevel === level && w.homographClass === c)]));
    // Prioritize the sound-and-usage weak classes over same-form words, which Japanese speakers already read.
    const rotation: ClassHomograph[] = ["none", "different", "same", "similar", "none", "posMismatch", "same"];
    while ([...queues.values()].some((q) => q.length > 0)) {
      for (const c of rotation) {
        const next = queues.get(c)?.shift();
        if (next) ordered.push(next);
      }
    }
  }
  return ordered;
}

/** Reorders items so the same task type rarely appears twice in a row; intro cards stay directly before their first T1. */
export function interleaveItems(blocks: ItemTask[][]): ItemTask[] {
  const remaining = [...blocks];
  const result: ItemTask[] = [];
  while (remaining.length > 0) {
    const last = result[result.length - 1];
    let index = remaining.findIndex((b) => b[0]?.taskType !== last?.taskType);
    if (index < 0) index = 0;
    const [block] = remaining.splice(index, 1);
    result.push(...(block ?? []));
  }
  return result;
}

/** Builds the ordered list of items for one practice session. */
export class BuilderSession {
  private readonly builder: BuilderTask;

  /** Creates a session builder. */
  constructor(
    private readonly catalog: CatalogContent,
    private readonly model: ModelLearner,
    private readonly random: SourceRandom,
  ) {
    this.builder = new BuilderTask(catalog, model, random);
  }

  /** Plans the session at time `now`. `dayStart` is the timestamp of local midnight for the daily new-word limit. */
  buildSession(now: number, dayStart: number, settings: SettingsSession = settingsSessionDefault): ItemTask[] {
    const warmup = this.buildWarmup();
    const reviews = this.buildReviews(now, settings);
    const fresh = this.buildNewWords(dayStart, settings, reviews.length);
    const middle = interleaveItems(shuffleArray([...reviews.map((r) => [r]), ...fresh.blocks], this.random));
    // Tone checks of new words come after a few other items (short spacing instead of immediate repetition).
    for (const item of fresh.tonesLater) middle.splice(Math.min(middle.length, 3 + Math.floor(this.random() * Math.max(1, middle.length - 2))), 0, item);
    const grammar = this.buildGrammarBlock(now);
    const main = [...warmup, ...middle, ...grammar];
    const transfer = this.buildTransfer(Math.max(2, Math.round(main.length * 0.25)));
    return [...main, ...transfer];
  }

  /** 4 perception items targeting the weakest tones and segmental contrasts. */
  private buildWarmup(): ItemTask[] {
    const contrasts: ContrastSegment[] = [...contrastsSegment];
    const weights = contrasts.map((c) => this.model.segmentPerception.measureRateError(c));
    return [this.builder.buildTone({ phase: "warmup" }), this.builder.buildSegment(pickWeighted(contrasts, weights, this.random), { phase: "warmup" }), this.builder.buildTone({ phase: "warmup" }), this.builder.buildSegment(pickWeighted(contrasts, weights, this.random), { phase: "warmup" })];
  }

  /** Due edges ordered by lowest recall probability. */
  private buildReviews(now: number, settings: SettingsSession): ItemTask[] {
    const due = this.model
      .listEdgesDue(now)
      .map((edge) => ({ edge, r: this.model.measureRetrievability(edge.kind, edge, now) }))
      .sort((a, b) => a.r - b.r)
      .slice(0, settings.reviewsMax);
    return due.map(({ edge }) => this.buildItemEdge(edge, "review"));
  }

  private buildItemEdge(edge: StateEdge, phase: "review" | "transfer", level: LevelSupport = edge.level): ItemTask {
    if (edge.kind === "E2") return this.builder.buildPinyinInput(edge.wordId, { phase, level });
    if (edge.kind === "E3") return this.builder.buildToneSequence(edge.wordId, { phase, level });
    return this.builder.buildPictureChoice(edge.wordId, "T1", { phase, level });
  }

  /** New words: intro + first T1 kept together; tone identification added later in the session. */
  private buildNewWords(dayStart: number, settings: SettingsSession, countReviews: number): { blocks: ItemTask[][]; tonesLater: ItemTask[] } {
    let limit = settings.newPerDay - this.model.countIntroducedSince(dayStart);
    // Reduce new words automatically on heavy review days.
    if (countReviews >= settings.reviewsMax) limit = 0;
    else if (countReviews >= settings.reviewsMax / 2) limit = Math.floor(limit / 2);
    const words = orderCurriculum(this.catalog.words)
      .filter((w) => !this.model.wordsIntroduced.has(w.id))
      .slice(0, Math.max(0, Math.min(limit, 5)));
    return {
      blocks: words.map((w) => [this.builder.buildIntro(w.id, "new"), this.builder.buildPictureChoice(w.id, "T1", { phase: "new", level: 1 })]),
      tonesLater: words.map((w) => this.builder.buildToneSequence(w.id, { phase: "new", level: 1 })),
    };
  }

  /** One grammar point per session: due or weakest introduced point, otherwise the next new one. */
  private buildGrammarBlock(now: number): ItemTask[] {
    const introduced = this.catalog.grammarPoints.filter((g) => this.model.grammar.get(g.id)?.card);
    const due = introduced.filter((g) => (this.model.grammar.get(g.id)?.card?.due.getTime() ?? Infinity) <= now);
    const isReadyForNew = introduced.every((g) => (this.model.grammar.get(g.id)?.countReviews ?? 0) >= 3);
    const next = this.catalog.grammarPoints.find((g) => !this.model.grammar.get(g.id)?.card);
    let target = due[0];
    let isNew = false;
    if (!target && next && isReadyForNew) {
      target = next;
      isNew = true;
    }
    target ??= introduced.find((g) => !this.model.grammar.get(g.id)?.isMastered);
    if (!target) return [];
    const level = this.model.grammar.get(target.id)?.level ?? 0;
    const items: ItemTask[] = isNew ? [this.builder.buildGrammarInfo(target.id, "grammar")] : [];
    for (let i = 0; i < 3; i++) items.push(this.builder.buildRoleChoice(target.id, { phase: "grammar", level }));
    return items;
  }

  /** Transfer checks: known words with a different voice/speed and unseen grammar sentences, without support. */
  private buildTransfer(count: number): ItemTask[] {
    const edgesKnown = [...this.model.edges.values()].filter((e) => e.kind === "E1" && e.isEnabled && e.level >= 2);
    const grammarKnown = this.catalog.grammarPoints.filter((g) => (this.model.grammar.get(g.id)?.countReviews ?? 0) >= 3);
    const items: ItemTask[] = [];
    for (const edge of shuffleArray(edgesKnown, this.random).slice(0, Math.ceil(count / 2))) {
      items.push(this.builder.buildPictureChoice(edge.wordId, "T1", { phase: "transfer", level: Math.max(3, edge.level) as LevelSupport, slotSpeaker: "alternate", novelty: "novel" }));
    }
    for (const point of shuffleArray(grammarKnown, this.random).slice(0, count - items.length)) {
      items.push(this.builder.buildRoleChoice(point.id, { phase: "transfer", level: 3, slotSpeaker: "alternate" }));
    }
    return shuffleArray(items, this.random);
  }
}
