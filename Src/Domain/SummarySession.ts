// Summarizes a finished session for the reflection screen (effort on hard formats and the main confusion, not a score).
import { normalizeBase, parseSyllable } from "./Pinyin";
import type { ContrastSegment, EventResponse } from "./Types";

/** Reflection data for one session. */
export interface SummarySession {
  countHardFormats: number;
  toneWeak: { expected: number; given: number; count: number } | null;
  segmentWeak: { contrast: ContrastSegment; count: number } | null;
  transfer: { correct: number; total: number };
}

/** Collects (expected, given) tone pairs from wrong tone-related answers. */
function collectConfusionsTone(event: EventResponse): [number, number][] {
  if (event.correct !== false || event.response === "") return [];
  if (event.taskType === "T2_TONE") return [[Number(event.expected), Number(event.response)]];
  if (event.taskType === "T2_WORD") {
    const given = event.response.split("-").map(Number);
    return event.expected
      .split("-")
      .map(Number)
      .map((e, i): [number, number] => [e, given[i] ?? 0])
      .filter(([e, g]) => e !== g);
  }
  if (event.taskType === "T3") {
    const given = event.response.split(" ");
    return event.expected
      .split(" ")
      .map((exp, i): [number, number] | null => {
        const e = parseSyllable(exp);
        const g = parseSyllable(given[i] ?? "");
        return normalizeBase(e.base) === normalizeBase(g.base) && e.tone !== g.tone && e.tone !== 5 ? [e.tone, g.tone] : null;
      })
      .filter((p): p is [number, number] => p !== null);
  }
  return [];
}

/** Builds the reflection summary from the events of one session. */
export function summarizeSession(events: readonly EventResponse[]): SummarySession {
  const tones = new Map<string, number>();
  const segments = new Map<ContrastSegment, number>();
  for (const event of events) {
    for (const [e, g] of collectConfusionsTone(event)) tones.set(`${e}-${g}`, (tones.get(`${e}-${g}`) ?? 0) + 1);
    if (event.correct === false && event.errorTag.startsWith("segment:") && event.errorTag !== "segment:other") {
      const contrast = event.errorTag.slice("segment:".length) as ContrastSegment;
      segments.set(contrast, (segments.get(contrast) ?? 0) + 1);
    }
  }
  const toneTop = [...tones.entries()].sort((a, b) => b[1] - a[1])[0];
  const segmentTop = [...segments.entries()].sort((a, b) => b[1] - a[1])[0];
  const transfer = events.filter((e) => e.phase === "transfer" && e.correct !== null);
  return {
    countHardFormats: events.filter((e) => e.correct !== null && ["T1", "T2_WORD", "T3", "T6"].includes(e.taskType)).length,
    toneWeak: toneTop && toneTop[1] >= 2 ? { expected: Number(toneTop[0].split("-")[0]), given: Number(toneTop[0].split("-")[1]), count: toneTop[1] } : null,
    segmentWeak: segmentTop && segmentTop[1] >= 2 ? { contrast: segmentTop[0], count: segmentTop[1] } : null,
    transfer: { correct: transfer.filter((e) => e.correct).length, total: transfer.length },
  };
}
