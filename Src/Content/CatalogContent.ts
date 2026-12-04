// Read-only access point for all learning content (words, minimal pairs, grammar).
import type { Word } from "../Domain/Types";
import wordsJson from "./Words.json";
import { grammarPoints, participants, templatesSentence, type GrammarPoint, type Participant, type TemplateSentence } from "./GrammarPoints";
import { pairsSegment, setsTone, type PairSegment, type SetTone } from "./MinimalPairs";

/** Content version recorded in every response event. */
export const versionContent = "2026.12-hsk30-2021";

/** Immutable catalog of learning content with lookup helpers. */
export class CatalogContent {
  readonly words: readonly Word[];
  readonly grammarPoints: readonly GrammarPoint[];
  readonly templates: readonly TemplateSentence[];
  readonly participants: readonly Participant[];
  readonly setsTone: readonly SetTone[];
  readonly pairsSegment: readonly PairSegment[];
  private readonly wordsById: Map<string, Word>;

  /** Creates a catalog; defaults to the bundled content. */
  constructor(words: readonly Word[] = wordsJson as Word[]) {
    this.words = words;
    this.grammarPoints = grammarPoints;
    this.templates = templatesSentence;
    this.participants = participants;
    this.setsTone = setsTone;
    this.pairsSegment = pairsSegment;
    this.wordsById = new Map(words.map((w) => [w.id, w]));
  }

  /** Returns the word with the given id or throws. */
  getWord(id: string): Word {
    const word = this.wordsById.get(id);
    if (!word) throw new Error(`Unknown word ${id}`);
    return word;
  }

  /** Returns the word with the given id, if any. */
  findWord(id: string): Word | undefined {
    return this.wordsById.get(id);
  }

  /** Returns the grammar point with the given id or throws. */
  getGrammarPoint(id: string): GrammarPoint {
    const point = this.grammarPoints.find((g) => g.id === id);
    if (!point) throw new Error(`Unknown grammar point ${id}`);
    return point;
  }
}
