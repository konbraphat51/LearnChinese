# LearnChinese

[English version](./README.md)

日本語母語話者のための、音から学ぶ中国語（普通話）学習アプリです。スマートフォンやPCのブラウザで動作します（ホーム画面に追加できるPWA、オフライン対応）。

日本語話者は漢字から中国語の意味を推測できるため、聞き取り・発音・構文処理の弱さが隠れがちです。本アプリは1語を複数の**技能エッジ**（音→意味、意味→ピンイン、声調知覚 など）に分けてそれぞれFSRSで復習間隔を管理し、漢字だけでは解けない課題、最小対による声調・子音の知覚訓練を行い、**解離指数**（同じ語での「漢字→意味」正答率 − 「音声→意味」正答率）で効果を測ります。

設計の根拠は [Docs/DesignSpec.ja.md](./Docs/DesignSpec.ja.md)、コード構成は [Docs/Architecture.ja.md](./Docs/Architecture.ja.md) を参照してください。

## 主な機能

- 初回診断（約10〜15分）: 層別抽出した同じ語で音声→意味と漢字→意味、声調と分節音の知覚、役割が逆転する文の理解。
- 毎日のセッション: 混同行列に基づく知覚ウォームアップ、技能エッジ単位のFSRS復習、音声から導入する新出語、文法対比ブロック、別の声・未見の文による転移確認、振り返り画面。
- 課題: T1 聞いて絵を選ぶ（音の近い誤答選択肢）、T2 声調・声調パターン・子音の同定、T3 意味からピンイン入力（声調番号つき）、T6 文から意味役割の図を選ぶ。
- エッジごとの支援レベル L0〜L4、誤答後の短い間隔での再出題。
- 進捗: 解離指数の推移（全体と日中同形分類別）、声調の混同行列、対立ごとの正答率、文法の習得状況、語ごとのエッジ状態。
- 研究用: 追記型の回答イベントログ（IndexedDB）、設計書のスキーマに沿ったCSV出力、JSONバックアップと復元、匿名学習者ID、条件ラベル。
- 画面幅に応じたレイアウト: スマホでは下部タブバー、PCなど横長（900px以上）ではサイドバーと複数列のカード。
- PCでの練習用キーボード操作: `1`〜`9` で選択、`Enter` で次へ、`Space` / `R` で再生。
- UIは英語と日本語。

## 必要なもの

- Web Speech API と **中国語（zh-CN）の読み上げ音声** が使えるブラウザ
  - Android: 設定 → テキスト読み上げ → Google → 中国語をインストール
  - iPhone: 設定 → アクセシビリティ → 読み上げコンテンツ → 声 → 中国語
  - Windows: 設定 → 時刻と言語 → 音声認識 → 中国語（簡体字）を追加
- 開発時: Node.js 22 以上、pnpm 10 以上

## セットアップ（`git clone` から）

```bash
git clone https://github.com/konbraphat51/LearnChinese.git
cd LearnChinese
pnpm install
pnpm dev
```

`pnpm dev` は全インターフェースで待ち受けます。PCでは表示されたURLを、スマホでは同じWi-Fi上でNetwork URLを開いてください。多くのブラウザではLAN上のHTTPでも読み上げは動きますが、動かない場合は下記のHTTPSのデプロイ版かトンネリングを使ってください。

## 2回目以降の起動

```bash
pnpm dev
```

学習データは端末ごとのブラウザのIndexedDBに保存されます。端末間で移すには **進捗 → バックアップ（JSON）** を使ってください。

## GitHub Pages へのデプロイ

`.github/workflows/Deploy.yml` が push のたびに整形チェック・lint・テスト・ビルドを行い、`main` をGitHub Pagesに公開します。リポジトリで一度だけ **Settings → Pages → Source: GitHub Actions** を設定してください。`https://<owner>.github.io/LearnChinese/` でHTTPS配信され、ホーム画面に追加できます。

## 主なコマンド

| コマンド             | 用途                                                                            |
| -------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`           | 開発サーバー（LANからアクセス可）                                               |
| `pnpm build`         | 型チェックと本番ビルド（`dist/`）                                               |
| `pnpm preview`       | 本番ビルドの配信                                                                |
| `pnpm test`          | 単体テスト（Vitest）                                                            |
| `pnpm lint`          | ESLint                                                                          |
| `pnpm format`        | Prettier                                                                        |
| `pnpm typecheck`     | vue-tsc による型チェック                                                        |
| `pnpm content:build` | `Content/WordAnnotations.psv` とHSKデータから `Src/Content/Words.json` を再生成 |

## 教材とライセンス

- 語彙とレベル: HSK 3.0（2021年大綱）、[ivankra/hsk30](https://github.com/ivankra/hsk30)（MIT）を `Content/Vendor/` に同梱。ピンインは CC-CEDICT（CC BY-SA 4.0）。
- `Content/WordAnnotations.psv` の日中同形分類・絵文字・意味は開発者による**暫定分類**です。設計書では2名による確認が必要とされています。
- 音声は端末の読み上げ音声であり、母語話者の録音ではありません（制約はアーキテクチャ文書を参照）。
