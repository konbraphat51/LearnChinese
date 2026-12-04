# アーキテクチャ

[English](./Architecture.md)

LearnChinese はクライアントのみで動くPWA（Vue 3 + TypeScript + Vite）です。学習者の状態はすべて、IndexedDBに保存する追記型の**回答イベントログ**から導出します。設計書の「ログを正本にし、状態と指標はログから再計算できるようにする」に従っています。

## 層構成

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
  subgraph Domain["Domain（純粋なTypeScript、単体テスト対象）"]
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

レスポンシブ対応: 境界は900pxの1つだけです。それ未満は幅560pxの1列と固定の下部タブバー（`BarNavigation`）、それ以上は `App.vue` がサイドバー付きのグリッドに切り替わり、各画面は `Src/Styles/Global.css` の共通クラス `.layout-cards`（CSSの段組み）で2列になります。練習画面は1列のまま（最大760px）。`useShortcutsTask` は `RunnerTask` 内の `.option`・`.button-primary`・`.button-play` をキー操作でクリックします。番号バッジとキー操作の案内は `(hover: hover) and (pointer: fine)` の端末でのみ表示します。

## 主なクラス

クラス図は英語版 [Architecture.md](./Architecture.md#main-classes) と同じです。命名はリポジトリの規約に従い、主要名詞を先頭に置きます（`ModelLearner`、`SchedulerEdge`、`EventResponse`）。

| クラス                        | 責務                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| `CatalogContent`              | 語・文法項目・例文テンプレート・最小対の読み取り専用カタログ                                           |
| `ModelLearner`                | イベントの再生による学習者モデル（エッジの記憶状態、支援レベル、混同行列、文法習得、診断・テスト記録） |
| `SchedulerEdge`               | エッジ種別ごとのFSRSインスタンスと、回答結果から評価（Again〜Easy）への変換                            |
| `BuilderTask`                 | 課題の具体化（誤答選択肢、支援の表示、未見の例文の生成）                                               |
| `BuilderSession`              | セッション構成（ウォームアップ、復習と新出語の混合、文法、転移確認）                                   |
| `BuilderAssessment`           | 初回診断とテストの構成                                                                                 |
| `CalculatorDissociation`      | 解離指数（全体・日中同形分類別）                                                                       |
| `ScorerTask` / `FactoryEvent` | 採点・誤り分類と、回答イベントの生成                                                                   |

## 回答の流れ

```mermaid
sequenceDiagram
  participant L as 学習者
  participant T as 課題コンポーネント
  participant R as RunnerTask
  participant S as ScorerTask
  participant F as FactoryEvent
  participant U as useLearner
  participant DB as StoreEvent (IndexedDB)
  participant M as ModelLearner
  L->>T: 選択肢をタップ／ピンインを入力
  T->>R: answer {answer, replays, supportsUsed, speakerId}
  R->>S: scoreAnswer(item, answer)
  S-->>R: response, expected, correct, errorTag
  R->>F: createEvent(item, result, context, model)
  R->>U: recordEvent(event)
  U->>DB: addEvent（プレーンなJSONのコピー）
  U->>M: applyEvent(event)
  M->>M: エッジのFSRS更新、支援レベル、混同統計
  R->>R: 誤答なら3問後に再出題を挿入
  R-->>L: フィードバック（漢字・ピンイン・意味・日本語の同形語の注意）
```

起動時に `useLearner.loadLearner()` が全イベントを読み込み `ModelLearner.rebuild` を呼ぶため、スケジューラや指標を後から変えても過去の全履歴で再評価されます。

## 設計規則と実装箇所

| 設計上の規則                                                                           | 実装                                                                |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 語ごとに技能エッジ E1〜E6 を分ける。同形同義語の E5 は既知                             | `ModelLearner.introduceWord`                                        |
| E2 は E1 の初回正答後に有効化                                                          | `ModelLearner.applyEvent`（T1、診断）                               |
| エッジ種別ごとにパラメータを分けたFSRS                                                 | `SchedulerEdge`                                                     |
| 誤答→Again、ヒント・再生多数・支援中→Hard、速い→Easy、それ以外→Good                    | `convertOutcomeToRating`                                            |
| 支援レベル L0〜L4（支援なし2連続正答で上げ、2連続誤答で下げ、L4は1日以上の遅延後のみ） | `ModelLearner.updateLevel`                                          |
| T1の誤答選択肢は意味ではなく音の近い語                                                 | `BuilderTask.createOptionsPicture`、`Phonology.measureDistanceWord` |
| T2の誤答選択肢は学習者の声調混同行列に従う                                             | `BuilderTask.buildToneSequence`、`buildTone`                        |
| ピンインは音節と声調を分けて採点、辞書形と変調後の形を両方許容                         | `Pinyin.scorePinyin`、`applySandhi`                                 |
| 文法の習得は未見の例文での連続正答で判定                                               | `ModelLearner.reviewGrammar`、`BuilderTask.buildRoleChoice`         |
| セッション順序: ウォームアップ → 復習＋新出語（混合） → 文法 → 転移確認（約2割）       | `BuilderSession.buildSession`                                       |
| 復習が多い日は新出語を自動で減らす                                                     | `BuilderSession.buildNewWords`                                      |
| 回答後は必ず漢字を表示                                                                 | `PanelFeedback`                                                     |
| 診断は音声ブロックを漢字ブロックより先に、同一の選択肢で実施                           | `BuilderAssessment.buildBlocksModality`                             |
| 解離指数は両方の正答率とともに、同形分類別にも算出                                     | `CalculatorDissociation`                                            |
| 振り返りは正答数ではなく弱点と難しい形式への取り組み量                                 | `SummarySession`、`PanelReflection`                                 |

## 設計書との相違と制約

| 設計書                                                                                      | 本実装                                                                                                                   | 理由・今後                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| PWA＋Python（FastAPI）のAPI                                                                 | クライアントのみのPWA。ロジックはすべてTypeScript                                                                        | サーバーや費用なしでスマホで動かすため。イベントログとCSV出力はスキーマを保っているので、多人数の研究時にPython APIを追加できる。 |
| 知覚訓練とテストは母語話者の録音                                                            | 端末の読み上げ音声。声のスロット（訓練用／別の声／テスト専用）を持ち、声が1つなら高さを変える                            | 録音素材がまだないため。録音ファイルへの差し替えは `PlayerSpeech` 1か所で行える。読み上げ音声の声調は母語話者の確認が必要。       |
| 教材: HSK 1〜2 の約500語、文法対比セット約30組                                              | 183語（HSK 1〜4）、文法8項目・テンプレート23個                                                                           | 第0段階の教材作成。同形分類は暫定で、2名の確認が必要。                                                                            |
| 練習と別の評価項目バンク                                                                    | テストは学習済みの語を使うが、テスト専用の声・フィードバックなし・モダリティ間で同一選択肢とし、スケジューリングから除外 | カウンターバランスした専用バンクは第2段階。                                                                                       |
| 診断での任意の録音、T4/T5/T7/T8、ピッチ曲線、群の割り当てを含む実験モード、遅延テストの通知 | 未実装（第2段階以降）                                                                                                    | 条件ラベルと匿名IDは記録しているので後で分析に使える。                                                                            |
| 絵・場面の選択肢                                                                            | 絵文字と短い意味ラベル                                                                                                   | 画像素材がないため。絵文字ならバンドルも小さい。                                                                                  |
