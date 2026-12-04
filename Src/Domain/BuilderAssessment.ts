// Builds the initial diagnosis and repeatable assessments that measure the kanji–audio dissociation.
import type { CatalogContent } from "../Content/CatalogContent";
import { BuilderTask } from "./BuilderTask";
import type { ItemTask, OptionPicture } from "./ItemTask";
import type { ModelLearner } from "./ModelLearner";
import { shuffleArray, type SourceRandom } from "./Random";
import type { ContrastSegment, PhaseSession, Word } from "./Types";
import { contrastsSegment } from "./Types";

/** Grammar points probed during diagnosis. */
const grammarDiagnosis = ["g:svo", "g:ba", "g:bei", "g:jiegei"];

/** Builds diagnosis and assessment item lists. */
export class BuilderAssessment {
  private readonly builder: BuilderTask;

  /** Creates the builder. */
  constructor(
    private readonly catalog: CatalogContent,
    private readonly model: ModelLearner,
    private readonly random: SourceRandom,
  ) {
    this.builder = new BuilderTask(catalog, model, random);
  }

  /** Samples words stratified by homograph group: same-form, false friends, non-homographs. */
  sampleWordsStratified(pool: readonly Word[], countPerStratum: number): Word[] {
    const strata: ((w: Word) => boolean)[] = [(w) => w.homographClass === "same", (w) => w.homographClass === "similar" || w.homographClass === "different" || w.homographClass === "posMismatch", (w) => w.homographClass === "none"];
    const chosen: Word[] = [];
    for (const isInStratum of strata) chosen.push(...shuffleArray(pool.filter(isInStratum), this.random).slice(0, countPerStratum));
    return chosen;
  }

  /** Audio block first, then the same words with kanji and identical options (so only the stimulus modality differs). */
  buildBlocksModality(words: readonly Word[], phase: PhaseSession): ItemTask[] {
    const optionsByWord = new Map<string, OptionPicture[]>(words.map((w) => [w.id, this.builder.createOptionsPicture(w)]));
    const common = { phase, isAssessment: true, slotSpeaker: "heldout" as const, level: 2 as const, novelty: "novel" as const };
    const audio = shuffleArray(words, this.random).map((w) => this.builder.buildPictureChoice(w.id, "ASSESS_AUDIO", common, optionsByWord.get(w.id)));
    const kanji = shuffleArray(words, this.random).map((w) => this.builder.buildPictureChoice(w.id, "ASSESS_KANJI", common, optionsByWord.get(w.id)));
    return [...audio, ...kanji];
  }

  /** Initial diagnosis: audio→meaning, kanji→meaning, tone perception, segmental perception and role-reversal syntax. */
  buildDiagnosis(): ItemTask[] {
    const pool = this.catalog.words.filter((w) => ["1", "2", "3"].includes(w.hskLevel));
    const words = this.sampleWordsStratified(pool, 4);
    const items = this.buildBlocksModality(words, "diagnosis");
    for (let i = 0; i < 6; i++) items.push(this.builder.buildTone({ phase: "diagnosis", isAssessment: true }));
    const wordsTone = shuffleArray(
      pool.filter((w) => w.syllables.length === 2 && !words.includes(w) && !w.syllables.some((s) => s.endsWith("5"))),
      this.random,
    ).slice(0, 4);
    for (const w of wordsTone) items.push(this.builder.buildToneSequence(w.id, { phase: "diagnosis", level: 2, isAssessment: true }));
    const segments: ContrastSegment[] = shuffleArray([...contrastsSegment, ...contrastsSegment], this.random);
    for (const c of segments) items.push(this.builder.buildSegment(c, { phase: "diagnosis", isAssessment: true }));
    for (const g of grammarDiagnosis) items.push(this.builder.buildRoleChoice(g, { phase: "diagnosis", level: 0, isAssessment: true }));
    return items;
  }

  /** Repeatable assessment on learned words (filled with other words if fewer are learned). */
  buildAssessment(countPerStratum = 4): ItemTask[] {
    const learned = this.catalog.words.filter((w) => this.model.wordsIntroduced.has(w.id));
    let words = this.sampleWordsStratified(learned, countPerStratum);
    if (words.length < countPerStratum * 3) {
      const rest = this.sampleWordsStratified(
        this.catalog.words.filter((w) => !words.includes(w)),
        countPerStratum,
      );
      words = [...words, ...rest].slice(0, countPerStratum * 3);
    }
    return this.buildBlocksModality(words, "assessment");
  }
}
