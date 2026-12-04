// Tests for the event-sourced learner model, session planning, scoring and the dissociation index.
import { describe, expect, it } from "vitest";
import { Rating } from "ts-fsrs";
import { CatalogContent } from "../Src/Content/CatalogContent";
import { BuilderAssessment } from "../Src/Domain/BuilderAssessment";
import { BuilderSession, interleaveItems, orderCurriculum } from "../Src/Domain/BuilderSession";
import { BuilderTask } from "../Src/Domain/BuilderTask";
import { calculateDissociation } from "../Src/Domain/CalculatorDissociation";
import { createEvent } from "../Src/Domain/FactoryEvent";
import type { ItemTask } from "../Src/Domain/ItemTask";
import { ModelLearner } from "../Src/Domain/ModelLearner";
import { createRandom } from "../Src/Domain/Random";
import { convertOutcomeToRating, SchedulerEdge } from "../Src/Domain/SchedulerEdge";
import { scoreAnswer } from "../Src/Domain/ScorerTask";
import type { EventResponse } from "../Src/Domain/Types";

const catalog = new CatalogContent();
const scheduler = new SchedulerEdge();
const day = 86_400_000;
const start = Date.UTC(2026, 0, 1, 9);

/** Answers an item correctly or wrongly and returns the event. */
function answer(item: ItemTask, isCorrect: boolean, timestamp: number, model: ModelLearner): EventResponse {
  let value = "";
  switch (item.kind) {
    case "pictureChoice":
      value = isCorrect ? item.wordId : (item.options.find((o) => o.wordId !== item.wordId)?.wordId ?? "");
      break;
    case "toneChoice":
      value = String(isCorrect ? item.answer : item.tones.find((t) => t !== item.answer));
      break;
    case "toneSequenceChoice":
      value = isCorrect ? (item.answers[0] ?? "") : (item.options.find((o) => !item.answers.includes(o)) ?? "");
      break;
    case "segmentChoice":
      value = isCorrect ? item.answer : (item.options.find((o) => o.syllable !== item.answer)?.syllable ?? "");
      break;
    case "pinyinInput":
      value = isCorrect ? item.syllables.join("") : "zzz1";
      break;
    case "roleChoice":
      value = String(isCorrect ? item.answerIndex : 1 - item.answerIndex);
      break;
    default:
      break;
  }
  const score = scoreAnswer(item, value);
  return createEvent(item, { ...score, latencyMs: 3000, replays: 1, supportsUsed: [], speakerId: "test" }, { learnerId: "L", sessionId: `s${timestamp}`, condition: "", timestamp }, model);
}

describe("convertOutcomeToRating", () => {
  const base = { isCorrect: true, supportsUsed: [], replays: 1, latencyMs: 2000, latencyMedianMs: 4000, isScaffolded: false };
  it("maps outcomes to FSRS ratings", () => {
    expect(convertOutcomeToRating({ ...base, isCorrect: false })).toBe(Rating.Again);
    expect(convertOutcomeToRating({ ...base, supportsUsed: ["pinyin"] })).toBe(Rating.Hard);
    expect(convertOutcomeToRating({ ...base, replays: 3 })).toBe(Rating.Hard);
    expect(convertOutcomeToRating({ ...base, latencyMs: 3000 })).toBe(Rating.Good);
    expect(convertOutcomeToRating(base)).toBe(Rating.Easy);
  });
});

describe("ModelLearner", () => {
  it("introduces words, enables E2 after a correct E1, and rebuilds identically from the log", () => {
    const events: EventResponse[] = [];
    let model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(1));
    const push = (e: EventResponse): void => {
      events.push(e);
      model.applyEvent(e);
    };
    push(answer(builder.buildIntro("w:汽车", "new"), true, start, model));
    expect(model.getEdge("w:汽车", "E1")?.isEnabled).toBe(true);
    expect(model.getEdge("w:汽车", "E2")?.isEnabled).toBeFalsy();
    expect(model.getEdge("w:汽车", "E6")?.isEnabled).toBe(true);
    push(answer(builder.buildPictureChoice("w:汽车", "T1", { phase: "new", level: 1 }), true, start + 1000, model));
    expect(model.getEdge("w:汽车", "E2")?.isEnabled).toBe(true);
    push(answer(builder.buildPictureChoice("w:汽车", "T1", { phase: "review", level: 1 }), true, start + 2000, model));
    expect(model.getEdge("w:汽车", "E1")?.level).toBe(2);
    model = ModelLearner.rebuild(events, catalog, scheduler);
    expect(model.getEdge("w:汽车", "E1")?.level).toBe(2);
    expect(model.getEdge("w:汽车", "E1")?.countReviews).toBe(2);
  });

  it("marks E5 of same-form words as known and records tone confusion", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(2));
    model.applyEvent(answer(builder.buildIntro("w:学习", "new"), true, start, model));
    expect(model.getEdge("w:学习", "E5")?.isKnown).toBe(true);
    const item = builder.buildToneSequence("w:学习", { phase: "new", level: 1 });
    model.applyEvent(answer(item, false, start + 1000, model));
    expect(model.tonePerception.countTotal()).toBe(2);
  });

  it("requires a one-day delay before reaching support level 4", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(3));
    model.applyEvent(answer(builder.buildIntro("w:猫", "new"), true, start, model));
    for (let i = 0; i < 8; i++) model.applyEvent(answer(builder.buildPictureChoice("w:猫", "T1", { phase: "review", level: model.getEdge("w:猫", "E1")?.level ?? 1 }), true, start + (i + 1) * 60_000, model));
    expect(model.getEdge("w:猫", "E1")?.level).toBe(3);
    for (let i = 0; i < 2; i++) model.applyEvent(answer(builder.buildPictureChoice("w:猫", "T1", { phase: "review", level: 3 }), true, start + (i + 2) * day, model));
    expect(model.getEdge("w:猫", "E1")?.level).toBe(4);
  });

  it("tracks grammar mastery on novel sentences only", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(4));
    model.applyEvent(answer(builder.buildGrammarInfo("g:ba", "grammar"), true, start, model));
    for (let i = 0; i < 4; i++) model.applyEvent(answer(builder.buildRoleChoice("g:ba", { phase: "grammar", level: 0 }), true, start + i * 1000, model));
    expect(model.grammar.get("g:ba")?.isMastered).toBe(true);
  });
});

describe("BuilderTask", () => {
  it("creates sound-similar distractors with distinct pictures", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(5));
    const item = builder.buildPictureChoice("w:买", "T1", { phase: "review" });
    expect(item.options).toHaveLength(4);
    expect(new Set(item.options.map((o) => o.emoji)).size).toBe(4);
    expect(item.options.map((o) => o.wordId)).toContain("w:卖");
  });

  it("accepts both dictionary and sandhi forms in tone sequences", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(6));
    const item = builder.buildToneSequence("w:水果", { phase: "review" });
    expect(item.answers).toEqual(["3-3", "2-3"]);
    expect(item.options).not.toContain("2-3");
    expect(item.options).toHaveLength(4);
  });

  it("builds role reversal options for T6", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(7));
    const item = builder.buildRoleChoice("g:bei", { phase: "grammar" });
    const [a, b] = item.options;
    expect(a?.idFirst).toBe(b?.idSecond);
    expect(item.hanzi).toContain("被");
    expect(item.novelty).toBe("novel");
  });
});

describe("BuilderSession", () => {
  it("orders the curriculum with mixed homograph classes", () => {
    const first = orderCurriculum(catalog.words).slice(0, 4);
    expect(new Set(first.map((w) => w.homographClass)).size).toBeGreaterThanOrEqual(3);
  });

  it("avoids identical consecutive task types where possible", () => {
    const model = new ModelLearner(catalog, scheduler);
    const builder = new BuilderTask(catalog, model, createRandom(8));
    const blocks = [[builder.buildTone({ phase: "warmup" })], [builder.buildTone({ phase: "warmup" })], [builder.buildSegment("nasal", { phase: "warmup" })]];
    const types = interleaveItems(blocks).map((i) => i.taskType);
    expect(types[0]).not.toBe(types[1]);
  });

  it("plans a session for a new learner with warm-up, new words and grammar", () => {
    const model = new ModelLearner(catalog, scheduler);
    const items = new BuilderSession(catalog, model, createRandom(9)).buildSession(start, start - 3600_000);
    const kinds = items.map((i) => i.kind);
    expect(items.slice(0, 4).every((i) => i.phase === "warmup")).toBe(true);
    expect(kinds).toContain("intro");
    expect(kinds).toContain("grammarInfo");
    const introIndex = kinds.indexOf("intro");
    expect(items[introIndex + 1]?.kind).toBe("pictureChoice");
  });
});

describe("Diagnosis and dissociation index", () => {
  it("builds a diagnosis with matched audio and kanji blocks and computes the index", () => {
    const model = new ModelLearner(catalog, scheduler);
    const items = new BuilderAssessment(catalog, model, createRandom(10)).buildDiagnosis();
    const audio = items.filter((i) => i.taskType === "ASSESS_AUDIO");
    const kanji = items.filter((i) => i.taskType === "ASSESS_KANJI");
    expect(audio).toHaveLength(12);
    expect(new Set(kanji.map((i) => i.itemId))).toEqual(new Set(audio.map((i) => i.itemId)));
    // Kanji all correct, audio half correct.
    items.forEach((item, i) => {
      const isCorrect = item.taskType === "ASSESS_AUDIO" ? i % 2 === 0 : true;
      model.applyEvent({ ...answer(item, isCorrect, start + i, model), sessionId: "diag" });
    });
    const result = calculateDissociation(model.assessments.get("diag")!);
    expect(result.count).toBe(12);
    expect(result.accuracyKanji).toBe(1);
    expect(result.accuracyAudio).toBe(0.5);
    expect(result.index).toBeCloseTo(0.5);
    expect(result.wordsDissociated).toHaveLength(6);
    expect(model.isDiagnosed).toBe(true);
    expect(model.wordsIntroduced.size).toBe(6);
  });
});

describe("scoreAnswer", () => {
  it("classifies pinyin production errors", () => {
    const model = new ModelLearner(catalog, scheduler);
    const item = new BuilderTask(catalog, model, createRandom(11)).buildPinyinInput("w:四", { phase: "review" });
    expect(scoreAnswer(item, "shi4").errorTag).toBe("segment:retroflex");
    expect(scoreAnswer(item, "si2").errorTag).toBe("tone");
    expect(scoreAnswer(item, "si4").correct).toBe(true);
  });
});
