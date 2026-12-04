# Design Specification: Chinese Learning Software for Native Japanese Speakers

> English translation of [DesignSpec.ja.md](./DesignSpec.ja.md). The Japanese version is the original.

Dec 4, 2026 · @R

## Design Summary

This software splits each word into separate skills such as "audio → meaning", "meaning → speech", "tone", "character form → sound", and "usage", and trains and records each one separately, so that understanding meaning through kanji does not mask a lack of mastery in the other skills. Its core consists of four parts: spaced repetition per skill unit, a set of tasks that cannot be solved by relying on kanji, perceptual training for tones and segmental sounds, and measuring effectiveness with a dissociation index.

**Goal:** To help native Japanese speakers move beyond the state of being able to answer correctly by guessing meaning from kanji, and to actually acquire Chinese listening comprehension, pronunciation, syntactic processing, and production.

**Design principles**

1. **Record skills separately**: Do not collapse a word's accuracy into a single value. Keep state for each combination of presentation condition (text / audio) and demand (comprehension / production).
2. **Use tasks that force the required processing**: For each task, state explicitly "which processing must be gone through in order to answer correctly". Kanji are not forbidden; in audio and production tasks they are shown after the answer.
3. **Do not spend time on Japanese learners' strengths**: Treat "character form → meaning" for same-form, same-meaning words as known from the start, and redirect practice time to sound and usage.
4. **Remove support gradually**: Show beginners kanji, pinyin, and audio all together, and as they succeed, progress to audio only, different speakers, and unseen sentences.
5. **Do not judge success by in-app accuracy**: Measure with independent test items, delayed tests, and transfer tests.
6. **Do not present unvalidated automatic scoring as definitive**: Withhold tone judgments when confidence is low, and make recording comparison the default.

**Assumptions**

- Target: native Japanese speakers, Standard Chinese (Putonghua), beginner to intermediate (roughly HSK 1–4).
- Main use cases: both individual study and effectiveness verification as research. Research logging and experimental condition assignment are built in from the start.
- Developer: assumed to be one person (Windows environment), building it first as a research prototype.

## Comparison of Product Forms

The recommendation is to make a web app (PWA) the main product. An Anki add-on is worth using as a pilot experiment to check the validity of the learning materials before developing the main product. A native app can wait until research results are in.

| Option                        | Pros                                                                                                                                                                                                                    | Cons                                                                                                                                                                                                                 | Priority                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| A. Web app (PWA) + Python API | The UI can be used on both Windows and smartphones. Microphone recording and audio playback are possible in the browser. Per-skill scheduling, experimental condition assignment, and log output can be designed freely | Weak offline use and notifications. Recording quality varies by browser and device                                                                                                                                   | Highest (main product)                                        |
| B. Anki note type + add-on    | FSRS is built in, so it runs fastest. Skill units can be approximated by splitting one word into multiple cards. Audio-only presentation and typed answers can be done with templates                                   | Hard to handle dependencies between skills (e.g., not showing production until listening comprehension passes), record presentation conditions, and manage experimental groups. Tone visualization is also difficult | For pilot experiments (validating materials and task formats) |
| C. Native app (Flutter, etc.) | Stable offline use, notifications, and recording quality                                                                                                                                                                | Highest development cost; overkill at the research stage                                                                                                                                                             | Later (at public release)                                     |

Running B for a few weeks first lets you try out the same-form classification of vocabulary, example sentences, audio materials, and task formats yourself or with a small group before implementing the main product. However, the dissociation index cannot be measured rigorously at the B stage, so claims of effectiveness are made with the main product.

## Overall Architecture

The system is divided into four parts: a client running in the browser, a Python server, a data layer, and offline content authoring. The learner model is the center of item selection; every response is recorded in an event log, from which states and evaluation metrics can be recomputed.

```mermaid
flowchart LR
  Client["Client (browser PWA)"] -->|answers, recordings| Session["Session control"]
  Session --> TaskEngine["Task engine"]
  Session --> Scheduler["Scheduler (FSRS per skill edge)"]
  Session --> Learner["Learner model"]
  Audio["Audio analysis"] --> Learner
  Session --> Log[("Response event log")]
  Log --> Eval["Evaluation & experiments (dissociation index)"]
  Log --> Learner
  Authoring["Offline content authoring"] --> Content[("Content data")]
  Content --> TaskEngine
```

The client displays tasks and sends answers and recordings to the server. On the server, session control decides the next item based on information from the task engine, the scheduler, and the learner model, and the results of audio analysis are also reflected in the learner model. The evaluation and experiment functions compute the dissociation index and other metrics from the response event log.

## Content Model

The core of the content data is the per-word "Japanese–Chinese same-form classification" and the per-sentence "semantic role annotation". The former determines the practice allocation for Japanese learners, and the latter serves as material for automatically generating "comprehension tasks that cannot be solved from content words alone".

### Word

| Field                                                 | Content                                                                                                                        | Use                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Simplified, traditional, and Japanese character forms | e.g., 学习／學習／学習                                                                                                         | Link to rules for character form differences (e.g., 讠↔言)          |
| Pinyin and tone sequence                              | Stored as tone numbers (xue2 xi2). The realized form after tone sandhi is stored separately                                    | Scoring, generating minimal pairs, sandhi of third tone, 一, and 不 |
| HSK level                                             | Based on the 2025 revised syllabus                                                                                             | Introduction order, coverage calculation for extensive reading      |
| Part of speech and collocations                       | Main parts of speech and typical co-occurring words                                                                            | Usage tasks, detecting part-of-speech mismatches                    |
| Japanese–Chinese same-form classification             | Same form, same meaning / same form, similar meaning / same form, different meaning / part-of-speech mismatch / different form | Initial state and practice allocation, trap-word distractors        |
| Japanese counterpart                                  | Meaning of the same-form word in Japanese                                                                                      | Explanations of same-form, different-meaning words                  |
| Polyphonic character flag                             | Whether the word contains a character with multiple readings                                                                   | Emphasis in character form → sound tasks                            |

Initial values for the same-form classification are imported from existing databases and checked by hand. The candidates are the 「日中対照漢字語データベース」 (Japanese–Chinese contrastive kanji-word database) (Nihongo Kyoiku No. 177, 2020), which classified by semantic correspondence the 7,074 words, among the top 20,000 most frequent Japanese words, that are written identically in Chinese; and the database by Xiong and Tamaoka (Kotoba no Kagaku No. 27, 2014), which records the Japanese–Chinese part-of-speech correspondence of 1,383 two-character kanji words. Both were built from the perspective of Chinese learners of Japanese, so they need to be matched against Chinese-side vocabulary (HSK vocabulary). The former reports that 82% of identically written words have nearly the same meaning, while 18% differ partially or completely.

### Skill Edge (SkillEdge)

Each word has the following skill edges, and the memory state of each is managed independently.

| Edge                        | Content                                                                             | Initial state for same-form, same-meaning words                                                               |
| --------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| E1 Audio → meaning          | Understands the meaning when hearing it                                             | Not acquired                                                                                                  |
| E2 Meaning → production     | Can type pinyin or speak from a situation or meaning                                | Not acquired                                                                                                  |
| E3 Tone perception          | Can identify the tone sequence when hearing it                                      | Not acquired                                                                                                  |
| E4 Character form → sound   | Can read the kanji in Chinese (without being pulled toward the Japanese reading)    | Not acquired                                                                                                  |
| E5 Character form → meaning | Understands the meaning when seeing the kanji                                       | Known (confirmation only)                                                                                     |
| E6 Usage                    | Can judge whether it can be used in a given situation, construction, or collocation | Emphasized only for same-form similar-meaning, same-form different-meaning, and part-of-speech mismatch words |

### Grammar Point (GrammarPoint)

Each grammar point has contrast sets (groups of sentences that differ only in form and change in meaning), error patterns common among Japanese learners, and explanatory text. The initial scope is: word order and interpretation of agent and patient, the position of time and place phrases, misuse of 是／吗, 了・过・着, resultative complements and their negation, directional complements, potential complements, the 把 and 被 constructions, measure words, the preposition 在, verb reduplication, and separable verbs.

### Example Sentence (Sentence)

Example sentences have kanji, pinyin, a Japanese translation, IDs of the words and grammar points they contain, and audio by speaker and by speed, plus a **semantic role annotation** (who, to whom, what, in which direction). For example, for "小王借给小李一本书", record "giver = 小王, recipient = 小李, object = 书". This makes it possible to automatically create picture-choice questions such as "which way did the book move?"

### Audio Material (AudioAsset)

Have audio from multiple speakers at multiple speeds for the same word or sentence. For perceptual training and evaluation tests, use native speaker recordings as much as possible to avoid the unnaturalness peculiar to synthesized speech. For large amounts of practice audio, use synthesized speech with a choice of multiple voices.

### Minimal Pair Set (MinimalPairSet)

Holds pairs of words that differ only in tone, only in aspiration (aspirated / unaspirated), only in -n / -ng, or only in retroflex / non-retroflex. Used for perceptual training and for generating distractors in multiple-choice questions.

## Learner Model

The learner model consists of three layers — memory state per skill edge, phonological confusion tendencies, and acquisition state per grammar point — all of which can be recomputed from the response event log. Keeping the log as the source of truth means that even if the scheduler or metrics are changed later, they can be re-evaluated on past data.

### The Three States

1. **Edge memory state**: For each skill edge, hold FSRS stability, difficulty, last review time, and recall probability.
2. **Phonological confusion matrix**: For tones (tones 1–4 + neutral tone), hold a "correct → response" confusion matrix for both perception and production. For segmental sounds, hold accuracy per contrast, such as aspirated / unaspirated, retroflexes, -n / -ng, and the simple final e. Perception and production are kept separately.
3. **Grammar point acquisition state**: Judged by whether contrast tasks were answered correctly in a row with previously unseen example sentences. Repeated correct answers on the same example sentence are not counted.

### Response Event Schema

| Field                             | Content                                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| learner_id, session_id, timestamp | Who and when                                                                                                                       |
| task_type                         | Task type (ID from the task engine table)                                                                                          |
| item_id, edge                     | Target word, sentence, or grammar point, and skill edge                                                                            |
| stimulus_modality                 | Combination of presentations (kanji / pinyin / audio / image or situation)                                                         |
| response_mode                     | Choice / pinyin input / Japanese input / recording                                                                                 |
| options_shown                     | Whether options were shown and their content (including distractor types)                                                          |
| supports_used                     | Use of kanji display, pinyin display, translation, example sentences, and hints                                                    |
| speaker_id, speed                 | Speaker and speed of the audio                                                                                                     |
| replays                           | Number of audio replays                                                                                                            |
| attempt_no                        | Whether it is the first attempt or a corrected answer                                                                              |
| latency_ms                        | Time to answer                                                                                                                     |
| response, correct, error_tag      | Response, correctness, error classification (unknown word / sound discrimination / word boundary / syntactic interpretation, etc.) |
| novelty                           | Whether it is a trained example or an unseen combination                                                                           |
| elapsed_days                      | Days since that edge was last practiced                                                                                            |
| condition                         | Experimental condition (in research mode)                                                                                          |
| audio_ref, f0_ref                 | References to the recording and the extracted pitch contour                                                                        |

With this schema, the state of "correct with kanji presentation but wrong with audio presentation" can be aggregated per word and per learner.

## Task Engine

A task is defined as a combination of "presentation", "response method", "processing forced", and "target edge", and at design time each task is confirmed to be unsolvable by guessing meaning from kanji alone. The initial version implements T1–T3 and T6, and the rest are added in stages.

### Task Types

| ID  | Task                          | Presentation → Response                                                                                                                                     | Processing forced                                            | Target edge | Introduction stage |
| --- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------- | ------------------ |
| T1  | Listen and choose the meaning | Audio → choose a picture or situation (no kanji options shown)                                                                                              | Word recognition from audio                                  | E1          | MVP                |
| T2  | Listen and identify the sound | Audio → choose the tone sequence or syllable. Options are minimal pairs                                                                                     | Discrimination of tones and segmental sounds                 | E3          | MVP                |
| T3  | Answer in pinyin              | Japanese meaning or situation → pinyin input (tone numbers required)                                                                                        | Recall of the phonological form                              | E2          | MVP                |
| T4  | Answer by speaking            | Situation or intent → recording                                                                                                                             | Speech production                                            | E2          | Stage 2            |
| T5  | Read kanji in Chinese         | Kanji → pinyin input or recording. Same-form words and polyphonic characters prioritized                                                                    | Suppressing the Japanese reading, and character form → sound | E4          | Stage 2            |
| T6  | Determine meaning from syntax | Sentence in audio (with kanji shown alongside at first) → choose a semantic role diagram                                                                    | Processing of word order and syntax                          | Grammar     | MVP                |
| T7  | Judge whether it can be used  | Sentence with context → judge appropriate or inappropriate, choose the appropriate word. Uses same-form different-meaning and part-of-speech mismatch words | Conditions of use in Chinese                                 | E6          | Stage 2            |
| T8  | Listen and arrange            | Audio → build the word order with pinyin cards. Extra cards such as 了, 着, and 在 are mixed in                                                             | Word order and position of function words                    | Grammar     | Stage 2            |
| T9  | Read and answer               | Graded text → questions on cause and effect, reference, and sequence                                                                                        | Discourse comprehension (using the kanji advantage)          | Reading     | Stage 3            |
| T10 | Purposeful conversation       | Role play with an information gap → speech                                                                                                                  | Use and repair                                               | Integrated  | Stage 4            |

Kanji are always shown after a task is answered, to reconnect meaning and sound. Kanji → meaning tasks (E5) are used only in the reading track and not for judging acquisition of audio or production.

### Distractor Generation Rules

- T1: Mix in pictures of **words that sound similar** (different tone, different aspiration), not words with similar meanings. This is so that the answer cannot be chosen without discriminating the sounds.
- T2: Prioritize contrasts with many errors in the learner's confusion matrix.
- T7: Mix in sentences with same-form different-meaning words and part-of-speech mismatch words that would be misinterpreted if read with the Japanese meaning or usage.
- T8: Mix in extra cards that invite errors common among Japanese learners (placing adverbials after the verb, adding 吗 to wh-questions, etc.).

### Scoring Responses

- Pinyin input: Score syllables and tones separately, and record tone errors in the confusion matrix. For tone sandhi, accept both the dictionary form and the realized form.
- Free-form Japanese input has large orthographic variation, making automatic scoring unstable, so it is avoided in the MVP in favor of picture or situation choices. If free input is introduced at a later stage, combine a list of acceptable answers with judgment by a language model, and spot-check the judgments by hand.
- Recordings: Follow the policy of the pronunciation module in the next section.

### Gradual Removal of Support

Each edge has a support level; consecutive correct answers advance it to the next level, and consecutive errors move it back one level.

1. **L0**: Audio + pinyin + kanji + translation (at introduction)
2. **L1**: Audio + pinyin
3. **L2**: Audio only (trained speaker)
4. **L3**: Audio only (different speaker or speed)
5. **L4**: Audio only, unseen context, after a delay spanning days

After an error, return to explanation and model presentation, and present the same item again at a short interval. Harder is not always better for learning, so if accuracy stays extremely low, lower the support level.

## Scheduler

The spaced repetition algorithm applies FSRS per skill edge. FSRS has public implementations in many languages, including Python and TypeScript, and the latest version is FSRS-6. However, in spaced repetition research on language learning, the difference between equal and expanding intervals is small (Kim & Webb, 2022); what determines outcomes is less the algorithm than what is reviewed as one unit and with which task it is recalled.

### Comparison of Options

| Option                        | Content                                                           | Pros                                                                                   | Cons                                                                                           | Priority                                   |
| ----------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Use FSRS per skill edge       | Treat one edge as one card                                        | Easy to implement; parameters can be optimized with accumulated data                   | Cannot represent dependencies between edges (e.g., learning the sound makes production easier) | Highest                                    |
| HLR (Duolingo-style)          | Regress the half-life from features (task format, support, delay) | Can handle differences in task format as features                                      | Requires a large amount of logs to train. Not usable at first                                  | Comparison baseline after data accumulates |
| Knowledge tracing (BKT / DKT) | Estimate acquisition probability as a latent variable             | Suited to targets like grammar points, where repetitions are not of the identical item | Large implementation and validation effort                                                     | Future consideration for grammar points    |

### Converting Responses to Ratings

FSRS takes a four-level rating (Again / Hard / Good / Easy), so task results are converted as follows.

- Incorrect → Again
- Correct using hints or support, or correct after repeated replays → Hard
- Correct without support → Good
- Correct without support, and response time sufficiently shorter than the learner's median for that task → Easy

Because difficulty differs by task format, FSRS parameters are separated by edge type and optimized individually once enough logs have accumulated.

### Order of Introducing New Words

1. New words are introduced from audio, starting with E1 (audio → meaning) and E3 (tone perception). Kanji are shown after the first answer.
2. E2 (production) is enabled only after the first correct answer on E1.
3. E4 (character form → sound) is enabled only for same-form words and polyphonic characters.
4. E5 (character form → meaning) for same-form, same-meaning words is registered as known, and only words missed in the diagnostic enter regular review.
5. E6 (usage) is enabled for same-form similar-meaning, same-form different-meaning, and part-of-speech mismatch words.

### Item Selection for One Session

1. Collect due edges in ascending order of recall probability.
2. Weight Japanese learners' weaknesses (prioritize E1, E2, and E3, and lower the weight of E5).
3. Set a daily limit on new words, and automatically reduce it on days with many due reviews.
4. Mix task formats so the same format does not repeat (interleaving).
5. Allocate roughly 20% of items to transfer checks that put learned words and constructions into unseen combinations.
6. Grammar points are spaced using sets of contrast tasks as the unit, and presented with new example sentences each time. This is because repeating the same example sentence leads to rote memorization of the sentence.

The target recall probability starts from the FSRS default of 0.9, and learners can adjust the daily load.

## Pronunciation and Tone Module

Perceptual training is the core, and production is supported by pitch contour visualization and recording comparison. Automatic tone judgment remains a supplementary display until its accuracy has been validated on data from Japanese speakers.

### Perceptual Training (MVP)

- Run minimal pair identification tasks (T2) with immediate feedback.
- Start with 1–2 speakers, increase the number of speakers according to accuracy, and progress from single syllables → two-syllable words → short sentences. Because there is counter-evidence that using many speakers from the start does not generalize (Dong et al., 2019), diversify gradually.
- The focus for Japanese learners is distinguishing the second and third tones, the fourth tone, aspirated / unaspirated, -n / -ng, and retroflexes. Items learners subjectively find difficult do not always match their actual errors, so items are chosen by the confusion matrix rather than by self-report.
- Show the correspondence between Kan-on endings and modern pronunciation (e.g., many characters ending in -i / -u in Kan-on end in -ng in Chinese) as explanation cards. However, their educational effect is unverified, so they are a target of effectiveness measurement.

### Production Support (Stage 2)

1. The learner records.
2. The server extracts the fundamental frequency (F0) (assuming parselmouth, which lets Praat's processing be called from Python).
3. To remove differences in speakers' voice pitch, convert to semitone values relative to each speaker's mean.
4. Display the contour overlaid on the model audio's contour, and let the learner listen and compare for themselves. The display is limited to the pitch contour and tone numbers (the benefit of adding color coding is small: Godfroid et al., 2017).

### Handling Automatic Judgment

Published tone classification accuracy is high for native speaker speech. For isolated syllables, CNNs reach up to the 99% range, and for continuous speech, there is a report of a context-using method improving from 79.5% to 92.6% on the AISHELL3 corpus. On the other hand, learner speech often falls between tone categories, and public training data are small. The public learner Chinese corpus LATIC is about 4 hours, and its speakers' native languages are Russian, Korean, French, and Arabic; it does not include Japanese speakers.

Therefore the following policy is adopted.

- Do not treat ASR converting to the correct kanji as evidence that the tones were correct.
- For the third tone, accept realized forms in context so that natural realizations such as the half-third tone are not counted as errors.
- If the classifier's confidence is below the threshold, display "judgment withheld" and defer to recording comparison.
- Judge "whether the tone categories are distinguished" rather than "native-likeness".
- As research, collect data in which two or more native speakers label tones on recordings of Japanese speakers, and report inter-rater agreement and the classifier's agreement. This becomes the foundation for building tone judgment for Japanese speakers.

## Initial Diagnostic and Session Flow

The initial diagnostic measures, per word, the state of "understood through kanji but not through sound", and uses it as the initial state and the baseline of the dissociation index. A regular session starts with perceptual training, mixes reviews and new words, and ends with a transfer check.

### Initial Diagnostic (about 15–20 minutes)

1. **Audio → meaning**: Present a word set (sampled in strata from HSK 1–3: same form same meaning, same form different meaning, and different form) as audio only, and have the learner choose a picture or situation.
2. **Kanji → meaning**: Present the same word set as above in kanji. Audio comes first so that the memory of having seen the kanji does not help with the audio task.
3. **Tone perception**: Identification with single-syllable and two-syllable minimal pairs.
4. **Segmental sounds**: Discrimination of aspirated / unaspirated, -n / -ng, and retroflexes.
5. **Syntactic comprehension**: A few pairs of sentences in which roles are reversed (T6).
6. **Optional speech**: Record a few words and save them for later comparison (not scored).

From the diagnostic results, set the initial state of each word's edges, the confusion matrix, the initial state of grammar points, and the baseline of the dissociation index.

### Regular Session (10–20 minutes)

1. **Perceptual warm-up** (about 2 minutes): Minimal pairs for contrasts that are weak in the confusion matrix.
2. **Review**: Present due edges, mixing task formats.
3. **New words**: Introduce from audio, proceeding in the order listen and choose → check kanji and meaning → reconfirm by sound.
4. **Grammar block**: After a short explicit explanation, contrast tasks (T6), and once familiar, production (T3, T4).
5. **Short listening and reading**: Short texts built from learned words. Listen first, then see the text.
6. **Transfer check**: A few unsupported questions with sentences in unseen combinations.
7. **Reflection**: Show today's weak point in one line (e.g., many confusions between the second and third tones). Display the amount of difficult formats attempted rather than the number of correct answers.

### Motivation Design

The learning effect of gamification is small to moderate, with large variation between studies (Sailer & Homner, 2020). Therefore rewards are given not for the number of correct answers but for the amount of audio-initiated and production tasks undertaken and for successful recall after a delay. Because streak rewards create an incentive to choose easy tasks, they are combined with a design in which learners cannot choose the task format.

## Evaluation and Research Features

Effectiveness is measured with test items separate from practice, immediately, after 1 week, and after 4 weeks, with the dissociation index as the primary metric. Research mode is built into the app itself, so everything from condition assignment to data export is completed within the app.

### Primary Metric: Dissociation Index

For the same word set, the dissociation index is the meaning accuracy under kanji presentation minus the meaning accuracy under audio presentation. A narrowing of this gap through the intervention, together with a rise in audio-presentation accuracy itself, is taken as direct evidence that this software has achieved its goal. Accuracy under kanji presentation is high from the outset and prone to ceiling effects, so both accuracies are reported, not just the difference.

### Test Item Bank

- Have evaluation-only items separate from practice items. Evaluation items are not presented in practice.
- Create multiple item sets of equivalent difficulty and counterbalance them across time points.
- Include unseen audio (different speakers), sentences that newly combine learned words and constructions, unsupported recall, and situation-appropriate speech. Do not make transfer tasks consisting entirely of unlearned words.

### Experiment Mode

| Feature                   | Content                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Condition assignment      | Randomly assign participants to a control group (practice centered on text and multiple choice) and an intervention group. Match study time and study content |
| Per-feature toggles       | Turn skill-edge separation, audio-initiated presentation, perceptual training, etc. on or off individually to isolate factors                                 |
| Scheduling delayed tests  | Notify participants about tests after 1 week and after 4 weeks                                                                                                |
| Speech evaluation export  | Export recordings with conditions blinded so native speaker raters can score them. Compute inter-rater reliability                                            |
| Data export               | Export response events in tabular form (for statistical analysis)                                                                                             |
| Consent and anonymization | Obtain consent for research participation, anonymize IDs, set retention periods for recordings                                                                |

### Secondary Metrics

Record retention rate, dropout rate, actual study time, subjective burden, enjoyment, and hint dependence. Report engagement metrics and learning metrics separately.

Experiments are preregistered and undergo ethics review at the affiliated institution.

## Technology Stack

The recommendation is a combination of a TypeScript PWA and a Python API server. Audio analysis, FSRS, text processing, and statistical analysis can be consolidated in Python, and development is possible on Windows.

| Option                                    | Configuration                                                                                                                                  | Pros                                                                                               | Cons                                                                     | Priority                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- |
| A. PWA + Python API                       | Front end: TypeScript + React (Vite). Recording via the Web Audio API. Server: Python (FastAPI); DB starts with SQLite and moves to PostgreSQL | Audio analysis and research analysis can be written in the same language. Works on smartphones too | Requires maintaining two languages                                       | Recommended                                                |
| B. Python only (NiceGUI, Streamlit, etc.) | Write the UI in Python too                                                                                                                     | Fastest to prototype                                                                               | Weak in smartphone usability, recording UI, and offline use              | Suited to internal research tools (content review, rating) |
| C. Flutter + Firebase                     | Native app                                                                                                                                     | Stable recording and offline use                                                                   | Audio analysis must be provided separately; heavy for the research stage | Public release stage                                       |

### Key Libraries and Data

| Purpose                                   | Candidates                                                                                                                                 | Notes                                                                                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spaced repetition                         | py-fsrs or ts-fsrs (public implementations from Open Spaced Repetition)                                                                    | Separate parameters by edge type                                                                                                                       |
| F0 extraction                             | parselmouth (Python interface to Praat)                                                                                                    | Implement speaker normalization ourselves                                                                                                              |
| Chinese word segmentation                 | jieba, pkuseg, etc.                                                                                                                        | Used for coverage calculation in extensive reading                                                                                                     |
| Dictionary                                | CC-CEDICT (Chinese–English dictionary)                                                                                                     | Because it is CC BY-SA, derived dictionary data must be published under the same license if published                                                  |
| Vocabulary list                           | HSK 3.0 vocabulary. A public repository with formatted CSVs is available (ivankra/hsk30, MIT)                                              | This repository is the 2021 edition. The November 2025 revised syllabus changed the number of words per level, so match it against the revised edition |
| Japanese–Chinese same-form classification | The Japanese–Chinese contrastive kanji-word database, Xiong and Tamaoka's part-of-speech database                                          | Confirm terms of use with the authors                                                                                                                  |
| Audio                                     | Native speaker recordings (for evaluation and perceptual training), cloud speech synthesis with a choice of multiple voices (for practice) | Have native speakers check synthesized speech for unnatural tones                                                                                      |
| Graded text generation                    | Large language model + vocabulary coverage verification after generation                                                                   | Instructions alone cannot keep to the vocabulary level, so a verify-and-regenerate loop is essential                                                   |

For development on Windows, a setup where the Python environment is managed with uv or similar, and FastAPI and the front-end dev server run in parallel locally, is easy to work with. Browsers do not allow recording except over HTTPS, so testing on real smartphones requires tunneling or a development certificate.

## MVP Roadmap

Establish the validity of the materials and evaluation first, and leave advanced speech AI and conversation features for last. Each stage advances when its "condition for moving on" is met, not after a set period.

1. **Stage 0: Preparing content data**
   - Add same-form classifications and skill edges to HSK 1–2 words (about 500 words in the revised syllabus). Create about 30 grammar contrast sets. Prepare minimal pair sets and native speaker recordings.
   - Optionally, try task formats yourself with an Anki note type.
   - Condition for moving on: Two people have assigned the same-form classification, the agreement rate has been checked, and disagreements have been resolved.
2. **Stage 1: MVP**
   - Initial diagnostic, T1, T2, T3, T6, FSRS per skill edge, gradual removal of support, response event log, dissociation index calculation.
   - Condition for moving on: In a small trial (e.g., 5–10 people), usability problems have been resolved, and the dissociation index can be measured and is stable on retest.
3. **Stage 2: Pronunciation and usage**
   - Recording and pitch contour visualization, T4, T5, T7, T8, scheduling delayed tests, evaluation item bank, experiment mode.
   - Condition for moving on: A comparison experiment against a control group (matched study time; immediate, 1-week, and 4-week tests) has been preregistered and run, and results are in.
4. **Stage 3: Extensive reading and listening**
   - Graded text generation with a vocabulary coverage verification loop, audio-synchronized highlighting, T9.
   - Condition for moving on: Native speakers have spot-checked the generated texts, and the error rate is within an acceptable range.
5. **Stage 4: Tone judgment and conversation**
   - Build a tone classifier from Japanese speakers' recordings and rating data collected from Stage 2 onward, and display it with confidence. Introduce limited conversation with goals and completion conditions (T10).

## Risks and Open Issues

The two biggest risks are the cost of creating the content data (same-form classification, semantic role annotation, native speaker audio) and that audio-centered tasks will be too hard for beginners, so they do not keep using it.

| Risk                                                                                                                                 | Impact                                                 | Mitigation                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| The same-form classification databases are aimed at Chinese learners of Japanese, and some words do not correspond to HSK vocabulary | Initial states for Japanese learners become inaccurate | Match against HSK vocabulary and classify the rest by hand. Correct each word's initial state using diagnostic results           |
| Creating semantic role annotations and contrast sets takes effort                                                                    | Not enough grammar tasks                               | Generate candidates with a language model and check them by hand. At first, focus on items with many errors by Japanese learners |
| Audio-centered tasks are hard and learners do not continue                                                                           | Dropout                                                | Automatic adjustment of support level, a limit on new words, rewards for the amount of difficult formats attempted               |
| FSRS assumes repetition of the same card, but the task format changes each time                                                      | Recall probability estimates are biased                | Parameter optimization per edge type, comparison of predictive accuracy with HLR                                                 |
| Recording quality varies by browser and device                                                                                       | F0 extraction and judgment become unstable             | Volume check before recording; withhold judgment for noisy recordings                                                            |
| Synthesized speech has unnatural tones                                                                                               | Learners learn the wrong sounds                        | Native speaker recordings for evaluation and perceptual training; native speakers spot-check synthesized speech                  |
| Revision of the HSK syllabus (word counts changed in the November 2025 edition)                                                      | Level settings drift                                   | Make the vocabulary list replaceable and record the version                                                                      |
| Licenses such as CC-CEDICT                                                                                                           | Constraints arise at public release                    | Track data sources and licenses, and decide the scope of publication in advance                                                  |

**Open issues**

- Whether to build it as an internal research tool or to plan for public release (licensing, server costs, and privacy handling change accordingly).
- Whether to limit the target level to HSK 1–4 or extend it to intermediate and above.
- How much native speaker recording and rating can be secured (budget and collaborators).
- Whether to include writing (handwriting) as a learning goal. If not, handwriting tasks will not be implemented.

## Sources

For the academic literature underlying the design, see the previous consolidated literature review. The materials newly checked for this design document are as follows.

- [Open Spaced Repetition (public implementations of FSRS)](https://github.com/open-spaced-repetition), [Example implementation of FSRS-6](https://raw.githubusercontent.com/open-spaced-repetition/fsrs-kotlin/main/README.md)
- [Zou et al. (2025) Machine Learning for Mandarin Tone Recognition: A Systematic Review (preprint)](https://www.preprints.org/frontend/manuscript/7613bfe7e50f0120e9e629e944e2247a/download_pub)
- [Tang & Li (2021) End-to-End Mandarin Tone Classification with Short Term Context Information](https://arxiv.org/pdf/2104.05657)
- [Wang, Shi & Wang (2024) Pitch-Aware RNN-T for Mandarin Chinese Mispronunciation Detection and Diagnosis](https://www.arxiv.org/pdf/2406.04595)
- [Scientific Reports (2025) Evaluating Mandarin tone pronunciation accuracy for second language learners using a ResNet-based Siamese network](https://pmc.ncbi.nlm.nih.gov/articles/PMC12238616/)
- [LATIC: A Non-native Pre-labelled Mandarin Chinese Validation Corpus (IEEE DataPort)](https://ieee-dataport.org/node/4319)
- [CC-CEDICT](https://cc-cedict.org/wiki/)
- [ivankra/hsk30 (HSK 3.0 vocabulary CSV)](https://github.com/ivankra/hsk30), [Vocabulary list based on the revised HSK 3.0 syllabus (studycli.org)](https://studycli.org/zh-CN/chinese-tools/hsk-6-vocabulary/)
- [「日中対照漢字語データベースの開発と応用」 (Development and application of a Japanese–Chinese contrastive kanji-word database) (Nihongo Kyoiku No. 177, 2020)](https://www.jstage.jst.go.jp/browse/nihongokyoiku/177/0/_contents/-char/en)
- [Xiong Kexin & Tamaoka Katsuo (2014) 「日中同形二字漢字語の品詞性に関する記述的分析」 (A descriptive analysis of the parts of speech of Japanese–Chinese homographic two-character kanji words) (Kotoba no Kagaku No. 27)](https://nagoya.repo.nii.ac.jp/record/18804/files/1402-1.pdf)
- [「日中品詞性が対応しない同形二字漢語の語彙表」 (A vocabulary list of Japanese–Chinese homographic two-character words whose parts of speech do not correspond) (KAKENHI 22K20232)](https://kaken.nii.ac.jp/grant/KAKENHI-PROJECT-22K20232/)
