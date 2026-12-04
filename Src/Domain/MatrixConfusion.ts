// Confusion statistics for tones (5x5 matrix) and segmental contrasts (accuracy counters).
import type { ContrastSegment } from "./Types";
import { contrastsSegment } from "./Types";

/** Tone confusion matrix: counts[expected-1][given-1], tones 1–5 (5 = neutral). */
export class MatrixConfusionTone {
  readonly counts: number[][] = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 0));

  /** Records one observation. Tones outside 1–5 are ignored. */
  addObservation(expected: number, given: number): void {
    const row = this.counts[expected - 1];
    if (!row || given < 1 || given > 5) return;
    row[given - 1] = (row[given - 1] ?? 0) + 1;
  }

  /** Error rate for an expected tone, smoothed with a Beta(1, 1) prior. */
  measureRateError(expected: number): number {
    const row = this.counts[expected - 1] ?? [];
    const total = row.reduce((s, c) => s + c, 0);
    const correct = row[expected - 1] ?? 0;
    return (total - correct + 1) / (total + 2);
  }

  /** Raw accuracy for an expected tone, or null without data. */
  measureAccuracy(expected: number): number | null {
    const row = this.counts[expected - 1] ?? [];
    const total = row.reduce((s, c) => s + c, 0);
    return total === 0 ? null : (row[expected - 1] ?? 0) / total;
  }

  /** Most frequent wrong answer for an expected tone (excluding itself), or null. */
  findConfusionTop(expected: number): number | null {
    const row = this.counts[expected - 1] ?? [];
    let best: number | null = null;
    let bestCount = 0;
    row.forEach((count, i) => {
      if (i + 1 !== expected && count > bestCount) {
        best = i + 1;
        bestCount = count;
      }
    });
    return best;
  }

  /** Total number of observations. */
  countTotal(): number {
    return this.counts.flat().reduce((s, c) => s + c, 0);
  }
}

/** Accuracy counters per segmental contrast. */
export class CounterContrast {
  readonly stats: Record<ContrastSegment, { correct: number; total: number }> = Object.fromEntries(contrastsSegment.map((c) => [c, { correct: 0, total: 0 }])) as Record<ContrastSegment, { correct: number; total: number }>;

  /** Records one trial. */
  addTrial(contrast: ContrastSegment, isCorrect: boolean): void {
    this.stats[contrast].total += 1;
    if (isCorrect) this.stats[contrast].correct += 1;
  }

  /** Error rate smoothed with a Beta(1, 1) prior. */
  measureRateError(contrast: ContrastSegment): number {
    const { correct, total } = this.stats[contrast];
    return (total - correct + 1) / (total + 2);
  }

  /** Raw accuracy or null without data. */
  measureAccuracy(contrast: ContrastSegment): number | null {
    const { correct, total } = this.stats[contrast];
    return total === 0 ? null : correct / total;
  }
}
