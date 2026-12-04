// Computes the dissociation index (kanji→meaning accuracy minus audio→meaning accuracy) per assessment run.
import type { RecordAssessment } from "./ModelLearner";
import type { ClassHomograph } from "./Types";
import { classesHomograph } from "./Types";

/** Accuracies and index for one subset of words. */
export interface StatsDissociation {
  accuracyKanji: number;
  accuracyAudio: number;
  index: number;
  count: number;
}

/** Dissociation result of one run. */
export interface ResultDissociation extends StatsDissociation {
  sessionId: string;
  phase: "diagnosis" | "assessment";
  timestamp: number;
  byClass: Partial<Record<ClassHomograph, StatsDissociation>>;
  /** Words understood from kanji but not from sound. */
  wordsDissociated: string[];
}

/** Computes accuracies over words answered in both modalities. */
function summarize(pairs: { kanji: boolean; audio: boolean }[]): StatsDissociation {
  const count = pairs.length;
  if (count === 0) return { accuracyKanji: 0, accuracyAudio: 0, index: 0, count: 0 };
  const accuracyKanji = pairs.filter((p) => p.kanji).length / count;
  const accuracyAudio = pairs.filter((p) => p.audio).length / count;
  return { accuracyKanji, accuracyAudio, index: accuracyKanji - accuracyAudio, count };
}

/** Calculates the dissociation index of one assessment record. */
export function calculateDissociation(record: RecordAssessment): ResultDissociation {
  const byWord = new Map<string, { kanji?: boolean; audio?: boolean; homographClass: ClassHomograph }>();
  for (const item of record.items) {
    const entry = byWord.get(item.wordId) ?? { homographClass: item.homographClass };
    // First answer per modality counts (later retries are ignored).
    if (entry[item.modality] === undefined) entry[item.modality] = item.isCorrect;
    byWord.set(item.wordId, entry);
  }
  const complete = [...byWord.entries()].filter(([, e]) => e.kanji !== undefined && e.audio !== undefined).map(([wordId, e]) => ({ wordId, kanji: e.kanji === true, audio: e.audio === true, homographClass: e.homographClass }));
  const byClass: Partial<Record<ClassHomograph, StatsDissociation>> = {};
  for (const c of classesHomograph) {
    const subset = complete.filter((p) => p.homographClass === c);
    if (subset.length > 0) byClass[c] = summarize(subset);
  }
  return {
    sessionId: record.sessionId,
    phase: record.phase,
    timestamp: record.timestamp,
    ...summarize(complete),
    byClass,
    wordsDissociated: complete.filter((p) => p.kanji && !p.audio).map((p) => p.wordId),
  };
}
