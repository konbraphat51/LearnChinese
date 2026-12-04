# Architecture

[日本語版](./Architecture.ja.md)

LearnChinese is a client-only PWA (Vue 3 + TypeScript + Vite). All learner state is derived from an append-only **response event log** stored in IndexedDB, as the design spec requires ("the log is the source of truth; state and metrics can be recomputed from it").

## Layers

```mermaid
flowchart TB
  subgraph UI["UI (Src/Views, Src/Components)"]
    Views["ViewHome / ViewPractice / ViewStats / ViewWords / ViewSettings"]
    Nav["BarNavigation"]
    Runner["RunnerTask"]
    Tasks["TaskPictureChoice (T1) · TaskToneChoice / TaskToneSequence / TaskSegmentChoice (T2) · TaskPinyinInput (T3) · TaskRoleChoice (T6)"]
  end
  subgraph State["Composables"]
    UseLearner["useLearner (events, model, settings)"]
    UsePlayback["usePlayback"]
    UseShortcuts["useShortcutsTask"]
  end
  subgraph Domain["Domain (pure TypeScript, unit-tested)"]
    BuilderSession --> BuilderTask
    BuilderAssessment --> BuilderTask
    BuilderTask --> Phonology
    ModelLearner --> SchedulerEdge
    ModelLearner --> MatrixConfusion
    ScorerTask --> Pinyin
    FactoryEvent
    CalculatorDissociation
    SummarySession
  end
  subgraph Services
    StoreEvent["StoreEvent (IndexedDB)"]
    PlayerSpeech["PlayerSpeech (Web Speech API)"]
    StoreSettings["StoreSettings (localStorage)"]
    ExporterEvent["ExporterEvent (CSV / JSON)"]
  end
  Content["Content: CatalogContent, Words.json, MinimalPairs, GrammarPoints"]
  Views --> Runner --> Tasks
  Runner --> UseLearner
  Runner --> UseShortcuts
  Tasks --> UsePlayback --> PlayerSpeech
  UseLearner --> StoreEvent
  UseLearner --> ModelLearner
  Views --> BuilderSession
  Views --> BuilderAssessment
  Domain --> Content
```

Responsive layout: one breakpoint at 900 px. Below it, a single 560 px column with a fixed bottom tab bar (`BarNavigation`); above it, `App.vue` switches to a sidebar grid and views use the shared `.layout-cards` class (CSS multi-column) from `Src/Styles/Global.css`. Practice stays one column (max 760 px). `useShortcutsTask` maps keys to clicks on `.option`, `.button-primary` and `.button-play` inside `RunnerTask`; number badges and the key hint appear only for `(hover: hover) and (pointer: fine)`.

## Main classes

```mermaid
classDiagram
  class CatalogContent {
    words: Word[]
    grammarPoints: GrammarPoint[]
    templates: TemplateSentence[]
    setsTone, pairsSegment
    getWord(id) Word
  }
  class ModelLearner {
    edges: Map~id, StateEdge~
    grammar: Map~id, StateGrammar~
    tonePerception, toneProduction: MatrixConfusionTone
    segmentPerception, segmentProduction: CounterContrast
    assessments: Map~sessionId, RecordAssessment~
    rebuild(events)$ ModelLearner
    applyEvent(event)
    listEdgesDue(now) StateEdge[]
  }
  class SchedulerEdge {
    createCard(t) Card
    reviewCard(kind, card, t, rating) Card
    measureRetrievability(kind, card, t) number
  }
  class BuilderTask {
    buildIntro / buildPictureChoice / buildToneSequence
    buildTone / buildSegment / buildPinyinInput
    buildRoleChoice / buildGrammarInfo
    createOptionsPicture(word)
  }
  class BuilderSession {
    buildSession(now, dayStart, settings) ItemTask[]
  }
  class BuilderAssessment {
    buildDiagnosis() ItemTask[]
    buildAssessment() ItemTask[]
  }
  class StateEdge {
    kind: E1..E6
    card: Card
    level: L0..L4
    isEnabled, isKnown
  }
  ModelLearner --> SchedulerEdge
  ModelLearner --> StateEdge
  BuilderSession --> BuilderTask
  BuilderAssessment --> BuilderTask
  BuilderTask --> ModelLearner
  BuilderTask --> CatalogContent
```

Naming follows the repository convention: class and file names put the head noun first (`ModelLearner`, `SchedulerEdge`, `EventResponse`).

## Answer flow

```mermaid
sequenceDiagram
  participant L as Learner
  participant T as Task component
  participant R as RunnerTask
  participant S as ScorerTask
  participant F as FactoryEvent
  participant U as useLearner
  participant DB as StoreEvent (IndexedDB)
  participant M as ModelLearner
  L->>T: tap option / type pinyin
  T->>R: answer {answer, replays, supportsUsed, speakerId}
  R->>S: scoreAnswer(item, answer)
  S-->>R: response, expected, correct, errorTag
  R->>F: createEvent(item, result, context, model)
  R->>U: recordEvent(event)
  U->>DB: addEvent (plain JSON copy)
  U->>M: applyEvent(event)
  M->>M: FSRS review of the edge, support level, confusion stats
  R->>R: if wrong: insert retry 3 items later
  R-->>L: feedback (characters, pinyin, meaning, Japanese homograph note)
```

At startup `useLearner.loadLearner()` reads all events and calls `ModelLearner.rebuild`, so changing the scheduler or metrics later re-evaluates the full history.

## Key rules (where in the code)

| Design rule                                                                                            | Implementation                                                                    |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Separate skill edges E1–E6 per word; E5 known for same-form-same-meaning words                         | `ModelLearner.introduceWord`                                                      |
| E2 enabled only after the first E1 success                                                             | `ModelLearner.applyEvent` (T1, diagnosis)                                         |
| FSRS per edge kind with separate parameter sets                                                        | `SchedulerEdge` (one FSRS instance per kind)                                      |
| Wrong → Again; hints/replays/scaffolded → Hard; fast → Easy; else Good                                 | `convertOutcomeToRating`                                                          |
| Support levels L0–L4; up after 2 unaided successes, down after 2 failures, L4 only after a 1-day delay | `ModelLearner.updateLevel`                                                        |
| T1 distractors are sound neighbors, not meaning neighbors                                              | `BuilderTask.createOptionsPicture` + `Phonology.measureDistanceWord`              |
| T2 distractors follow the learner's tone confusion matrix                                              | `BuilderTask.buildToneSequence`, `buildTone`                                      |
| Pinyin scoring separates segments and tones; dictionary and sandhi forms accepted                      | `Pinyin.scorePinyin`, `applySandhi`                                               |
| Grammar mastery = consecutive successes on unseen sentences                                            | `ModelLearner.reviewGrammar`, `BuilderTask.buildRoleChoice` (prefers unseen keys) |
| Session order: warm-up → reviews + new words (interleaved) → grammar → transfer (~20%)                 | `BuilderSession.buildSession`                                                     |
| New-word cap reduced on heavy review days                                                              | `BuilderSession.buildNewWords`                                                    |
| Characters always shown after the answer                                                               | `PanelFeedback`                                                                   |
| Diagnosis: audio block before kanji block, identical options                                           | `BuilderAssessment.buildBlocksModality`                                           |
| Dissociation index with both accuracies, by homograph class                                            | `CalculatorDissociation`                                                          |
| Reflection shows weak point and effort on hard formats, not a score                                    | `SummarySession`, `PanelReflection`                                               |

## Deviations from the design spec and limitations

| Spec                                                                                                                          | This implementation                                                                                                                       | Reason / next step                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PWA + Python (FastAPI) API                                                                                                    | Client-only PWA; all logic in TypeScript                                                                                                  | Runs on a phone with no server or hosting cost. The event log and CSV export keep the schema, so a Python API can be added later for multi-user studies. |
| Native-speaker recordings for perception and tests                                                                            | Device TTS (Web Speech API); voice slots trained / alternate / held-out; pitch shift when only one voice exists                           | No recordings available yet. `PlayerSpeech` is the single place to plug in recorded audio files. TTS tone accuracy must be checked by a native speaker.  |
| Content: ~500 HSK 1–2 words, ~30 grammar contrast sets                                                                        | 183 words (HSK 1–4), 8 grammar points / 23 templates                                                                                      | Stage-0 content work; homograph labels are provisional and need two raters.                                                                              |
| Separate evaluation item bank                                                                                                 | Assessments reuse learned words but with a held-out voice, no feedback, and identical options across modalities; excluded from scheduling | A dedicated item bank with counterbalanced forms is stage 2.                                                                                             |
| Optional recording in diagnosis; T4/T5/T7/T8, F0 visualization, experiment mode with group assignment, delayed-test reminders | Not implemented (stage 2+)                                                                                                                | `condition` label and anonymous ID are recorded for later analysis.                                                                                      |
| Picture/scene options                                                                                                         | Emoji with a short meaning label                                                                                                          | No image assets; emoji keep the bundle small.                                                                                                            |
