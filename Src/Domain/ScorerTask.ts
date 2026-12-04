// Scores learner answers for each task kind and classifies errors.
import type { ItemTask } from "./ItemTask";
import { parseInputPinyin, scorePinyin } from "./Pinyin";
import { classifyContrastSegment, tagErrorSound } from "./Phonology";
import type { TagError } from "./Types";

/** Scored part of a task result. */
export interface ScoreAnswer {
  response: string;
  expected: string;
  correct: boolean | null;
  errorTag: TagError;
  optionsShown: string[];
}

/** Scores an answer; `answer` is an option id, tone, sequence, syllable, diagram index or typed pinyin depending on the item kind. An empty answer means "I don't know". */
export function scoreAnswer(item: ItemTask, answer: string): ScoreAnswer {
  const score = scoreAnswerRaw(item, answer);
  return answer === "" && score.correct === false ? { ...score, errorTag: "" } : score;
}

function scoreAnswerRaw(item: ItemTask, answer: string): ScoreAnswer {
  switch (item.kind) {
    case "pictureChoice": {
      const chosen = item.options.find((o) => o.wordId === answer);
      const correct = answer === item.wordId;
      return { response: answer, expected: item.wordId, correct, errorTag: correct ? "" : tagErrorSound(item.syllables, chosen?.syllables ?? []), optionsShown: item.options.map((o) => o.wordId) };
    }
    case "toneChoice": {
      const correct = answer !== "" && Number(answer) === item.answer;
      return { response: answer, expected: String(item.answer), correct, errorTag: correct ? "" : "tone", optionsShown: item.tones.map(String) };
    }
    case "toneSequenceChoice": {
      const correct = item.answers.includes(answer);
      return { response: answer, expected: item.answers[0] ?? "", correct, errorTag: correct ? "" : "tone", optionsShown: item.options };
    }
    case "segmentChoice": {
      const correct = answer === item.answer;
      return { response: answer, expected: item.answer, correct, errorTag: correct ? "" : `segment:${item.contrast}`, optionsShown: item.options.map((o) => o.syllable) };
    }
    case "pinyinInput": {
      const score = scorePinyin(item.syllables, answer, item.hanzi);
      let errorTag: TagError = "";
      if (!score.isCorrect) {
        const wrongSegment = score.syllables.find((s) => !s.isSegmentCorrect);
        if (!score.isFormatValid) errorTag = "format";
        else if (wrongSegment) {
          const contrast = classifyContrastSegment(wrongSegment.expected, wrongSegment.given || "x1");
          errorTag = contrast && contrast !== "other" ? `segment:${contrast}` : "segment:other";
        } else errorTag = "tone";
      }
      return { response: parseInputPinyin(answer).join(" "), expected: item.syllables.join(" "), correct: score.isCorrect, errorTag, optionsShown: [] };
    }
    case "roleChoice": {
      const correct = answer !== "" && Number(answer) === item.answerIndex;
      return { response: answer, expected: String(item.answerIndex), correct, errorTag: correct ? "" : "syntax", optionsShown: item.options.map((o) => `${o.idFirst}>${o.idSecond}`) };
    }
    case "intro":
    case "grammarInfo":
      return { response: "", expected: "", correct: null, errorTag: "", optionsShown: [] };
  }
}
