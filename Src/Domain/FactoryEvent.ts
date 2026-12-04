// Converts an answered task item into a response event for the log.
import { versionContent } from "../Content/CatalogContent";
import type { ItemTask, ResultTask } from "./ItemTask";
import type { ModelLearner } from "./ModelLearner";
import type { EventResponse, KindEdge } from "./Types";

/** Session-level context attached to every event. */
export interface ContextEvent {
  learnerId: string;
  sessionId: string;
  condition: string;
  timestamp: number;
}

/** Describes the stimulus modality of an item (design spec: stimulus_modality). */
export function describeModality(item: ItemTask): string {
  switch (item.kind) {
    case "pictureChoice":
      return item.stimulus === "kanji" ? "hanzi" : item.showPinyin ? "audio+pinyin" : "audio";
    case "roleChoice":
      return ["audio", item.showPinyin ? "pinyin" : "", item.showHanzi ? "hanzi" : ""].filter((s) => s).join("+");
    case "pinyinInput":
      return "picture+meaning";
    case "intro":
      return "audio+pinyin+picture+meaning";
    case "grammarInfo":
      return "text";
    default:
      return "audio";
  }
}

/** Builds the response event; elapsed days are measured from the edge's last review in the current model. */
export function createEvent(item: ItemTask, result: ResultTask, context: ContextEvent, model?: ModelLearner): EventResponse {
  let elapsedDays: number | null = null;
  if (model && item.edge && item.edge.startsWith("E") && "wordId" in item) {
    elapsedDays = model.measureDaysElapsed(model.getEdge(item.wordId, item.edge as KindEdge), context.timestamp);
  } else if (model && item.kind === "roleChoice") {
    elapsedDays = model.measureDaysElapsed(model.grammar.get(item.grammarId), context.timestamp);
  }
  return {
    learnerId: context.learnerId,
    sessionId: context.sessionId,
    timestamp: context.timestamp,
    taskType: item.taskType,
    phase: item.phase,
    itemId: item.itemId,
    edge: item.edge,
    stimulusModality: describeModality(item),
    responseMode: item.kind === "pinyinInput" ? "pinyin" : item.kind === "intro" || item.kind === "grammarInfo" ? "none" : "choice",
    optionsShown: result.optionsShown,
    supportsUsed: result.supportsUsed,
    supportLevel: item.supportLevel,
    speakerId: result.speakerId,
    speed: item.speed,
    replays: result.replays,
    attemptNo: item.attemptNo,
    latencyMs: result.latencyMs,
    response: result.response,
    expected: result.expected,
    correct: result.correct,
    errorTag: result.errorTag,
    novelty: item.novelty,
    elapsedDays,
    condition: context.condition,
    isAssessment: item.isAssessment,
    audioRef: "",
    f0Ref: "",
    contentVersion: versionContent,
  };
}
