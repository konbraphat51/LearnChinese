// Builds concrete task items (options, distractors, support display) from content and learner state.
import type { CatalogContent } from "../Content/CatalogContent";
import type { Participant, TemplateSentence } from "../Content/GrammarPoints";
import type { DiagramRole, ItemBase, ItemGrammarInfo, ItemIntro, ItemPictureChoice, ItemPinyinInput, ItemRoleChoice, ItemSegmentChoice, ItemToneChoice, ItemToneSequenceChoice, OptionPicture, SlotSpeaker } from "./ItemTask";
import type { ModelLearner } from "./ModelLearner";
import { applySandhi, extractTones } from "./Pinyin";
import { measureDistanceWord } from "./Phonology";
import { createId, pickItem, pickWeighted, shuffleArray, type SourceRandom } from "./Random";
import type { ContrastSegment, LevelSupport, PhaseSession, Word } from "./Types";

/** Speech rate per voice slot: slower trained voice, natural-speed transfer and assessment voices. */
export const ratesSpeech: Record<SlotSpeaker, number> = { trained: 0.85, alternate: 1.05, heldout: 1.0 };

/** Options shared by builder methods. */
export interface OptionsBuild {
  phase: PhaseSession;
  level?: LevelSupport;
  attemptNo?: number;
  novelty?: "trained" | "novel";
  isAssessment?: boolean;
  slotSpeaker?: SlotSpeaker;
}

/** Creates task items; stateless apart from the random source. */
export class BuilderTask {
  /** Creates a builder bound to content, learner state and a random source. */
  constructor(
    private readonly catalog: CatalogContent,
    private readonly model: ModelLearner,
    private readonly random: SourceRandom,
  ) {}

  /** Builds the audio-first presentation of a new word. */
  buildIntro(wordId: string, phase: PhaseSession): ItemIntro {
    return { ...this.createBase({ phase, level: 0 }, "INTRO", wordId, "E1"), kind: "intro", wordId };
  }

  /** Builds a grammar explanation card. */
  buildGrammarInfo(grammarId: string, phase: PhaseSession): ItemGrammarInfo {
    return { ...this.createBase({ phase, level: 0 }, "GRAMMAR_INFO", grammarId, "grammar"), kind: "grammarInfo", grammarId };
  }

  /** Picks 3 sound-similar words with different pictures as distractors, plus the target (T1 distractor rule). */
  createOptionsPicture(word: Word): OptionPicture[] {
    const candidates = this.catalog.words
      .filter((w) => w.id !== word.id && w.emoji !== word.emoji && w.meaningEn !== word.meaningEn)
      .map((w) => ({ w, d: measureDistanceWord(word.syllables, w.syllables) + this.random() * 0.3 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 6);
    // Always keep the closest sound neighbor (e.g. a tone minimal pair) so the learner must attend to the sound.
    const chosen = [candidates[0], ...shuffleArray(candidates.slice(1), this.random).slice(0, 2)].filter((c) => c !== undefined).map((c) => c.w);
    return shuffleArray([word, ...chosen], this.random).map((w) => ({ wordId: w.id, emoji: w.emoji, meaningJa: w.meaningJa, meaningEn: w.meaningEn, syllables: w.syllables }));
  }

  /** Builds T1 (audio → picture) or an assessment item (audio or kanji → picture). */
  buildPictureChoice(wordId: string, taskType: "T1" | "ASSESS_AUDIO" | "ASSESS_KANJI", options: OptionsBuild, optionsPicture?: OptionPicture[]): ItemPictureChoice {
    const word = this.catalog.getWord(wordId);
    const level = options.level ?? 2;
    const slotSpeaker = options.slotSpeaker ?? (level >= 3 ? "alternate" : "trained");
    return {
      ...this.createBase({ ...options, level, slotSpeaker }, taskType, wordId, taskType === "ASSESS_KANJI" ? "E5" : "E1"),
      kind: "pictureChoice",
      wordId,
      stimulus: taskType === "ASSESS_KANJI" ? "kanji" : "audio",
      audioText: word.hanzi,
      hanzi: word.hanzi,
      syllables: word.syllables,
      options: optionsPicture ?? this.createOptionsPicture(word),
      showPinyin: taskType === "T1" && level <= 1,
    };
  }

  /** Builds T2 for a word: identify its tone sequence; distractors follow the learner's tone confusions. */
  buildToneSequence(wordId: string, options: OptionsBuild): ItemToneSequenceChoice {
    const word = this.catalog.getWord(wordId);
    const level = options.level ?? 2;
    const tones = extractTones(word.syllables);
    const answers = [...new Set([tones.join("-"), extractTones(applySandhi(word.syllables, word.hanzi)).join("-")])];
    const candidates: string[] = [];
    const weights: number[] = [];
    tones.forEach((tone, i) => {
      if (tone === 5) return;
      for (let alt = 1; alt <= 4; alt++) {
        if (alt === tone) continue;
        const sequence = [...tones];
        sequence[i] = alt;
        const key = sequence.join("-");
        if (answers.includes(key) || candidates.includes(key)) continue;
        candidates.push(key);
        const confusion = this.model.tonePerception.counts[tone - 1]?.[alt - 1] ?? 0;
        weights.push(1 + confusion + ((tone === 2 && alt === 3) || (tone === 3 && alt === 2) ? 1.5 : 0));
      }
    });
    const distractors: string[] = [];
    while (distractors.length < 3 && distractors.length < candidates.length) {
      const pick = pickWeighted(candidates, weights, this.random);
      if (!distractors.includes(pick)) distractors.push(pick);
    }
    return {
      ...this.createBase({ ...options, level, slotSpeaker: options.slotSpeaker ?? (level >= 3 ? "alternate" : "trained") }, "T2_WORD", wordId, "E3"),
      kind: "toneSequenceChoice",
      wordId,
      audioText: word.hanzi,
      syllables: word.syllables,
      options: shuffleArray([tones.join("-"), ...distractors], this.random),
      answers,
      showToneless: level <= 1,
    };
  }

  /** Builds a single-syllable tone identification item, targeting tones with high error rates. */
  buildTone(options: OptionsBuild): ItemToneChoice {
    const tonesAll = [1, 2, 3, 4];
    const target = pickWeighted(
      tonesAll,
      tonesAll.map((t) => this.model.tonePerception.measureRateError(t)),
      this.random,
    ) as 1 | 2 | 3 | 4;
    const set = pickItem(
      this.catalog.setsTone.filter((s) => s.hanziByTone[target]),
      this.random,
    );
    const hanzi = set.hanziByTone[target] ?? "";
    return {
      ...this.createBase({ ...options, level: options.level ?? 2 }, "T2_TONE", `tone:${set.base}${target}:${hanzi}`, "phonology"),
      kind: "toneChoice",
      audioText: hanzi,
      base: set.base,
      tones: Object.keys(set.hanziByTone).map(Number),
      answer: target,
    };
  }

  /** Builds a segmental contrast identification item. */
  buildSegment(contrast: ContrastSegment, options: OptionsBuild): ItemSegmentChoice {
    const pair = pickItem(
      this.catalog.pairsSegment.filter((p) => p.contrast === contrast),
      this.random,
    );
    const target = this.random() < 0.5 ? pair.a : pair.b;
    return {
      ...this.createBase({ ...options, level: options.level ?? 2 }, "T2_SEGMENT", `seg:${contrast}:${pair.a.syllable}/${pair.b.syllable}`, "phonology"),
      kind: "segmentChoice",
      contrast,
      audioText: target.hanzi,
      options: shuffleArray([pair.a, pair.b], this.random),
      answer: target.syllable,
    };
  }

  /** Builds T3 (meaning → pinyin with tones). */
  buildPinyinInput(wordId: string, options: OptionsBuild): ItemPinyinInput {
    const word = this.catalog.getWord(wordId);
    return {
      ...this.createBase({ ...options, level: options.level ?? 1 }, "T3", wordId, "E2"),
      kind: "pinyinInput",
      wordId,
      emoji: word.emoji,
      meaningJa: word.meaningJa,
      meaningEn: word.meaningEn,
      hanzi: word.hanzi,
      syllables: word.syllables,
    };
  }

  /** Builds T6 for a grammar point, preferring sentence combinations the learner has not seen. */
  buildRoleChoice(grammarId: string, options: OptionsBuild & { isNovelPreferred?: boolean }): ItemRoleChoice {
    const templates = this.catalog.templates.filter((t) => t.grammarId === grammarId);
    const seen = this.model.grammar.get(grammarId)?.keysSeen ?? new Set<string>();
    let choice = this.drawSentence(templates);
    if (options.isNovelPreferred ?? true) {
      for (let i = 0; i < 30 && seen.has(choice.key); i++) choice = this.drawSentence(templates);
    }
    const { template, x, y, key } = choice;
    const level = options.level ?? 0;
    const diagram = (first: Participant, second: Participant): DiagramRole => ({ frame: template.frame, idFirst: first.id, idSecond: second.id, icon: template.icon, labelJa: template.labelJa, labelEn: template.labelEn });
    const isCorrectFirst = this.random() < 0.5;
    const optionsDiagram = isCorrectFirst ? [diagram(x, y), diagram(y, x)] : [diagram(y, x), diagram(x, y)];
    const fill = (text: string, field: "hanzi" | "pinyin" | "nameJa" | "nameEn"): string => text.replace("{X}", x[field]).replace("{Y}", y[field]);
    return {
      ...this.createBase({ ...options, level, novelty: options.novelty ?? (seen.has(key) ? "trained" : "novel"), slotSpeaker: options.slotSpeaker ?? (level >= 3 ? "alternate" : "trained") }, "T6", `${grammarId}#${key}`, "grammar"),
      kind: "roleChoice",
      grammarId,
      keySentence: key,
      hanzi: fill(template.hanzi, "hanzi"),
      pinyin: capitalizeFirst(fill(template.pinyin, "pinyin")),
      ja: fill(template.ja, "nameJa"),
      en: capitalizeFirst(fill(template.en, "nameEn")),
      options: optionsDiagram,
      answerIndex: isCorrectFirst ? 0 : 1,
      showHanzi: level === 0,
      showPinyin: level <= 1,
    };
  }

  /** Returns a copy of an item for a short-interval retry, with a new key and incremented attempt number. */
  buildRetry<T extends ItemBase>(item: T): T {
    return { ...item, key: createId(this.random), attemptNo: item.attemptNo + 1 };
  }

  private drawSentence(templates: readonly TemplateSentence[]): { template: TemplateSentence; x: Participant; y: Participant; key: string } {
    const template = pickItem(templates, this.random);
    const group = pickItem(template.groups, this.random);
    const pool = shuffleArray(
      this.catalog.participants.filter((p) => p.group === group),
      this.random,
    );
    const x = pool[0] as Participant;
    const y = pool[1] as Participant;
    return { template, x, y, key: `${template.id}:${x.id}:${y.id}` };
  }

  private createBase(options: OptionsBuild, taskType: ItemBase["taskType"], itemId: string, edge: ItemBase["edge"]): ItemBase {
    const slotSpeaker = options.slotSpeaker ?? "trained";
    return {
      key: createId(this.random),
      taskType,
      phase: options.phase,
      itemId,
      edge,
      supportLevel: options.level ?? 2,
      slotSpeaker,
      speed: ratesSpeech[slotSpeaker],
      novelty: options.novelty ?? (slotSpeaker === "trained" ? "trained" : "novel"),
      attemptNo: options.attemptNo ?? 1,
      isAssessment: options.isAssessment ?? false,
    };
  }
}

/** Uppercases the first letter of a string. */
function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
