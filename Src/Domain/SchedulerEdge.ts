// FSRS scheduling per skill edge kind, and conversion of task outcomes into FSRS ratings.
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type FSRS, type Grade } from "ts-fsrs";
import type { KindEdge } from "./Types";

/** Scheduling key: a word edge kind or a grammar point. */
export type KindSchedule = KindEdge | "grammar";

/** Observable facts about one answer used to derive a rating. */
export interface OutcomeTask {
  isCorrect: boolean;
  supportsUsed: readonly string[];
  replays: number;
  latencyMs: number;
  /** Learner's median latency for this task type, or null if too few samples. */
  latencyMedianMs: number | null;
  /** Answers given while support level is L0/L1 count as scaffolded. */
  isScaffolded: boolean;
}

/** Converts a task outcome to an FSRS grade (design spec: answer-to-rating conversion). */
export function convertOutcomeToRating(outcome: OutcomeTask): Grade {
  if (!outcome.isCorrect) return Rating.Again;
  if (outcome.supportsUsed.length > 0 || outcome.replays > 2 || outcome.isScaffolded) return Rating.Hard;
  if (outcome.latencyMedianMs !== null && outcome.latencyMs < outcome.latencyMedianMs * 0.6) return Rating.Easy;
  return Rating.Good;
}

/** Holds one FSRS instance per schedule kind so parameters can be optimized separately later. */
export class SchedulerEdge {
  private readonly instances = new Map<KindSchedule, FSRS>();

  /** Creates schedulers with the given target retention (default 0.9). */
  constructor(retentionRequest = 0.9) {
    const kinds: KindSchedule[] = ["E1", "E2", "E3", "E4", "E5", "E6", "grammar"];
    for (const kind of kinds) {
      this.instances.set(kind, fsrs(generatorParameters({ request_retention: retentionRequest, enable_fuzz: false })));
    }
  }

  /** Creates a new card due immediately. */
  createCard(timestamp: number): Card {
    return createEmptyCard(new Date(timestamp));
  }

  /** Applies a review and returns the updated card. */
  reviewCard(kind: KindSchedule, card: Card, timestamp: number, rating: Grade): Card {
    return this.getInstance(kind).next(card, new Date(timestamp), rating).card;
  }

  /** Returns the probability of recall at the given time. */
  measureRetrievability(kind: KindSchedule, card: Card, timestamp: number): number {
    if (!card.last_review) return 0;
    return this.getInstance(kind).retrievability(card, new Date(timestamp));
  }

  private getInstance(kind: KindSchedule): FSRS {
    const instance = this.instances.get(kind);
    if (!instance) throw new Error(`No scheduler for ${kind}`);
    return instance;
  }
}
