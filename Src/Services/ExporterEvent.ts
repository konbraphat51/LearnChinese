// Exports the response event log as CSV (for statistics) or JSON (for backup), and parses JSON backups.
import type { EventResponse } from "../Domain/Types";

/** Column order of the CSV export (snake_case as in the design spec). */
const columns: [string, keyof EventResponse][] = [
  ["learner_id", "learnerId"],
  ["session_id", "sessionId"],
  ["timestamp", "timestamp"],
  ["task_type", "taskType"],
  ["phase", "phase"],
  ["item_id", "itemId"],
  ["edge", "edge"],
  ["stimulus_modality", "stimulusModality"],
  ["response_mode", "responseMode"],
  ["options_shown", "optionsShown"],
  ["supports_used", "supportsUsed"],
  ["support_level", "supportLevel"],
  ["speaker_id", "speakerId"],
  ["speed", "speed"],
  ["replays", "replays"],
  ["attempt_no", "attemptNo"],
  ["latency_ms", "latencyMs"],
  ["response", "response"],
  ["expected", "expected"],
  ["correct", "correct"],
  ["error_tag", "errorTag"],
  ["novelty", "novelty"],
  ["elapsed_days", "elapsedDays"],
  ["condition", "condition"],
  ["is_assessment", "isAssessment"],
  ["audio_ref", "audioRef"],
  ["f0_ref", "f0Ref"],
  ["content_version", "contentVersion"],
];

/** Quotes a CSV field when needed. */
function escapeCsv(value: unknown): string {
  const text = Array.isArray(value) ? value.join(";") : value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Converts events to CSV text with an ISO time column added. */
export function convertEventsToCsv(events: readonly EventResponse[]): string {
  const header = [...columns.map(([name]) => name), "time_iso"].join(",");
  const rows = events.map((e) => [...columns.map(([, key]) => escapeCsv(e[key])), new Date(e.timestamp).toISOString()].join(","));
  return `${[header, ...rows].join("\n")}\n`;
}

/** Converts events to a JSON backup string. */
export function convertEventsToJson(events: readonly EventResponse[]): string {
  return JSON.stringify({ format: "learnchinese-events", version: 1, events }, null, 2);
}

/** Parses a JSON backup; throws on an unexpected format. */
export function parseEventsJson(text: string): EventResponse[] {
  const data = JSON.parse(text) as { format?: string; events?: EventResponse[] };
  if (data.format !== "learnchinese-events" || !Array.isArray(data.events)) throw new Error("Not a LearnChinese backup file");
  return data.events;
}

/** Triggers a browser download of text content. */
export function downloadText(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
