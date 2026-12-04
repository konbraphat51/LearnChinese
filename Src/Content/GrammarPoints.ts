// Grammar points with contrast sentence templates annotated with semantic roles (for T6 role-diagram tasks).

/** Diagram frame describing how roles are drawn. */
export type FrameRole = "action" | "transfer" | "comparison" | "causative";

/** Participant group allowed in a template (reversible sentences only). */
export type GroupParticipant = "people" | "animals";

/** A character that can fill a role slot. */
export interface Participant {
  id: string;
  hanzi: string;
  pinyin: string;
  emoji: string;
  nameJa: string;
  nameEn: string;
  group: GroupParticipant;
}

/**
 * A sentence template. {X} fills role 1 (agent / giver / greater / causer), {Y} fills role 2
 * (patient / receiver / lesser / doer), independent of surface word order.
 */
export interface TemplateSentence {
  id: string;
  grammarId: string;
  frame: FrameRole;
  groups: GroupParticipant[];
  hanzi: string;
  pinyin: string;
  ja: string;
  en: string;
  /** Emoji for the action, object or attribute drawn in the diagram. */
  icon: string;
  labelJa: string;
  labelEn: string;
}

/** A grammar point taught with a contrast set. */
export interface GrammarPoint {
  id: string;
  titleJa: string;
  titleEn: string;
  pattern: string;
  explanationJa: string;
  explanationEn: string;
}

/** Characters used in role-reversal sentences. */
export const participants: readonly Participant[] = [
  { id: "xiaoming", hanzi: "小明", pinyin: "Xiǎo Míng", emoji: "👦", nameJa: "シャオミン", nameEn: "Xiaoming", group: "people" },
  { id: "xiaohong", hanzi: "小红", pinyin: "Xiǎo Hóng", emoji: "👧", nameJa: "シャオホン", nameEn: "Xiaohong", group: "people" },
  { id: "laoshi", hanzi: "老师", pinyin: "lǎoshī", emoji: "🧑‍🏫", nameJa: "先生", nameEn: "the teacher", group: "people" },
  { id: "mama", hanzi: "妈妈", pinyin: "māma", emoji: "👩", nameJa: "お母さん", nameEn: "Mom", group: "people" },
  { id: "gou", hanzi: "狗", pinyin: "gǒu", emoji: "🐶", nameJa: "犬", nameEn: "the dog", group: "animals" },
  { id: "mao", hanzi: "猫", pinyin: "māo", emoji: "🐱", nameJa: "猫", nameEn: "the cat", group: "animals" },
  { id: "ji", hanzi: "鸡", pinyin: "jī", emoji: "🐔", nameJa: "ニワトリ", nameEn: "the chicken", group: "animals" },
  { id: "ma", hanzi: "马", pinyin: "mǎ", emoji: "🐴", nameJa: "馬", nameEn: "the horse", group: "animals" },
];

/** Grammar points in teaching order. */
export const grammarPoints: readonly GrammarPoint[] = [
  {
    id: "g:svo",
    titleJa: "基本語順（主語＋動詞＋目的語）",
    titleEn: "Basic word order (S + V + O)",
    pattern: "X + V + Y",
    explanationJa: "中国語には「が」「を」のような助詞がありません。動詞の前が動作をする人、後ろが動作を受ける人です。語順を入れ替えると意味が逆になります。",
    explanationEn: "Chinese has no case particles like Japanese が/を. The noun before the verb does the action; the noun after it receives the action. Swapping them reverses the meaning.",
  },
  {
    id: "g:ba",
    titleJa: "把構文",
    titleEn: "The 把 construction",
    pattern: "X + 把 + Y + V + 結果",
    explanationJa: "「把」の前が動作をする人、「把」の直後が動作を受けるものです。日本語の「XがYを～してしまう」に近い語順です。",
    explanationEn: "The noun before 把 is the doer; the noun right after 把 is what the action is done to. It resembles Japanese 'X が Y を ~してしまう'.",
  },
  {
    id: "g:bei",
    titleJa: "被構文（受け身）",
    titleEn: "The 被 passive",
    pattern: "Y + 被 + X + V",
    explanationJa: "文頭が動作を受ける人、「被」の直後が動作をする人です。「YはXに～された」と訳します。文頭に来ても動作主とは限りません。",
    explanationEn: "The first noun receives the action and the noun right after 被 does it: 'Y was V-ed by X'. The first noun is not always the doer.",
  },
  {
    id: "g:jiegei",
    titleJa: "借给／跟…借（物の移動の方向）",
    titleEn: "借给 vs 跟…借 (direction of transfer)",
    pattern: "X + 借给 + Y + 物 ／ Y + 跟 + X + 借 + 物",
    explanationJa: "「借」だけでは「貸す」か「借りる」か決まりません。「X借给Y」は X→Y（貸す）、「Y跟X借」は X→Y（YがXから借りる）。物がどちらへ動くかに注目します。",
    explanationEn: "借 alone does not tell lend from borrow. 'X 借给 Y' means X lends to Y; 'Y 跟 X 借' means Y borrows from X. Track which way the object moves.",
  },
  {
    id: "g:gei",
    titleJa: "介詞「给」（相手を示す）",
    titleEn: "The preposition 给 (recipient)",
    pattern: "X + 给 + Y + V",
    explanationJa: "「给」の直後が動作の相手です。「X给Y打电话」は「XがYに電話をかける」。相手は動詞の前に置きます。",
    explanationEn: "The noun right after 给 is the recipient. 'X 给 Y 打电话' means X calls Y. The recipient comes before the verb.",
  },
  {
    id: "g:bi",
    titleJa: "比較「比」",
    titleEn: "Comparison with 比",
    pattern: "X + 比 + Y + 形容詞",
    explanationJa: "「X比Y高」は「XはYより高い」。形容詞の性質をより多く持つのは「比」の前の人です。",
    explanationEn: "'X 比 Y 高' means X is taller than Y. The noun before 比 has more of the quality.",
  },
  {
    id: "g:meiyou",
    titleJa: "比較の否定「没有」",
    titleEn: "Negative comparison with 没有",
    pattern: "Y + 没有 + X + 形容詞",
    explanationJa: "「Y没有X高」は「YはXほど高くない」。つまり X のほうが高いです。「比」と主語の位置が逆になる点に注意。",
    explanationEn: "'Y 没有 X 高' means Y is not as tall as X, so X is taller. Note the reversed position compared with 比.",
  },
  {
    id: "g:rang",
    titleJa: "使役「让」",
    titleEn: "Causative 让",
    pattern: "X + 让 + Y + V",
    explanationJa: "「X让Y去买菜」は「XがYに買い物に行かせる」。実際に動作をするのは「让」の直後の人です。",
    explanationEn: "'X 让 Y 去买菜' means X has Y go shopping. The person right after 让 actually does the action.",
  },
];

/** Sentence templates; each grammar point has several so that unseen combinations can be generated. */
export const templatesSentence: readonly TemplateSentence[] = [
  { id: "t:zhui", grammarId: "g:svo", frame: "action", groups: ["animals"], hanzi: "{X}在追{Y}。", pinyin: "{X} zài zhuī {Y}.", ja: "{X}が{Y}を追いかけている。", en: "{X} is chasing {Y}.", icon: "💨", labelJa: "追う", labelEn: "chases" },
  { id: "t:yao", grammarId: "g:svo", frame: "action", groups: ["animals"], hanzi: "{X}咬了{Y}。", pinyin: "{X} yǎo le {Y}.", ja: "{X}が{Y}を噛んだ。", en: "{X} bit {Y}.", icon: "🦷", labelJa: "噛む", labelEn: "bites" },
  { id: "t:deng", grammarId: "g:svo", frame: "action", groups: ["people"], hanzi: "{X}在等{Y}。", pinyin: "{X} zài děng {Y}.", ja: "{X}が{Y}を待っている。", en: "{X} is waiting for {Y}.", icon: "⏳", labelJa: "待つ", labelEn: "waits for" },
  { id: "t:kanjian", grammarId: "g:svo", frame: "action", groups: ["people", "animals"], hanzi: "{X}看见了{Y}。", pinyin: "{X} kànjiàn le {Y}.", ja: "{X}が{Y}を見かけた。", en: "{X} saw {Y}.", icon: "👀", labelJa: "見る", labelEn: "sees" },
  { id: "t:ba-yao", grammarId: "g:ba", frame: "action", groups: ["animals"], hanzi: "{X}把{Y}咬了。", pinyin: "{X} bǎ {Y} yǎo le.", ja: "{X}が{Y}を噛んだ。", en: "{X} bit {Y}.", icon: "🦷", labelJa: "噛む", labelEn: "bites" },
  { id: "t:ba-xiapao", grammarId: "g:ba", frame: "action", groups: ["animals"], hanzi: "{X}把{Y}吓跑了。", pinyin: "{X} bǎ {Y} xià pǎo le.", ja: "{X}が{Y}を驚かせて追い払った。", en: "{X} scared {Y} away.", icon: "😱", labelJa: "驚かす", labelEn: "scares" },
  { id: "t:ba-jiaoxing", grammarId: "g:ba", frame: "action", groups: ["people"], hanzi: "{X}把{Y}叫醒了。", pinyin: "{X} bǎ {Y} jiàoxǐng le.", ja: "{X}が{Y}を起こした。", en: "{X} woke {Y} up.", icon: "⏰", labelJa: "起こす", labelEn: "wakes" },
  { id: "t:bei-yao", grammarId: "g:bei", frame: "action", groups: ["animals"], hanzi: "{Y}被{X}咬了。", pinyin: "{Y} bèi {X} yǎo le.", ja: "{Y}は{X}に噛まれた。", en: "{Y} was bitten by {X}.", icon: "🦷", labelJa: "噛む", labelEn: "bites" },
  { id: "t:bei-xiapao", grammarId: "g:bei", frame: "action", groups: ["animals"], hanzi: "{Y}被{X}吓跑了。", pinyin: "{Y} bèi {X} xià pǎo le.", ja: "{Y}は{X}に驚かされて逃げた。", en: "{Y} was scared away by {X}.", icon: "😱", labelJa: "驚かす", labelEn: "scares" },
  { id: "t:bei-jiaoxing", grammarId: "g:bei", frame: "action", groups: ["people"], hanzi: "{Y}被{X}叫醒了。", pinyin: "{Y} bèi {X} jiàoxǐng le.", ja: "{Y}は{X}に起こされた。", en: "{Y} was woken up by {X}.", icon: "⏰", labelJa: "起こす", labelEn: "wakes" },
  { id: "t:jiegei", grammarId: "g:jiegei", frame: "transfer", groups: ["people"], hanzi: "{X}借给{Y}一本书。", pinyin: "{X} jiè gěi {Y} yì běn shū.", ja: "{X}が{Y}に本を一冊貸した。", en: "{X} lent {Y} a book.", icon: "📕", labelJa: "本", labelEn: "book" },
  { id: "t:genjie", grammarId: "g:jiegei", frame: "transfer", groups: ["people"], hanzi: "{Y}跟{X}借了一本书。", pinyin: "{Y} gēn {X} jiè le yì běn shū.", ja: "{Y}が{X}から本を一冊借りた。", en: "{Y} borrowed a book from {X}.", icon: "📕", labelJa: "本", labelEn: "book" },
  { id: "t:jiegei-qian", grammarId: "g:jiegei", frame: "transfer", groups: ["people"], hanzi: "{X}借给{Y}一百块钱。", pinyin: "{X} jiè gěi {Y} yì bǎi kuài qián.", ja: "{X}が{Y}に100元貸した。", en: "{X} lent {Y} 100 yuan.", icon: "💰", labelJa: "お金", labelEn: "money" },
  { id: "t:genjie-qian", grammarId: "g:jiegei", frame: "transfer", groups: ["people"], hanzi: "{Y}跟{X}借了一百块钱。", pinyin: "{Y} gēn {X} jiè le yì bǎi kuài qián.", ja: "{Y}が{X}から100元借りた。", en: "{Y} borrowed 100 yuan from {X}.", icon: "💰", labelJa: "お金", labelEn: "money" },
  { id: "t:gei-dianhua", grammarId: "g:gei", frame: "action", groups: ["people"], hanzi: "{X}给{Y}打电话。", pinyin: "{X} gěi {Y} dǎ diànhuà.", ja: "{X}が{Y}に電話をかける。", en: "{X} calls {Y}.", icon: "📞", labelJa: "電話する", labelEn: "calls" },
  { id: "t:gei-xiexin", grammarId: "g:gei", frame: "action", groups: ["people"], hanzi: "{X}给{Y}写信。", pinyin: "{X} gěi {Y} xiě xìn.", ja: "{X}が{Y}に手紙を書く。", en: "{X} writes {Y} a letter.", icon: "✉️", labelJa: "手紙を書く", labelEn: "writes to" },
  { id: "t:songgei", grammarId: "g:gei", frame: "transfer", groups: ["people"], hanzi: "{X}送给{Y}一个苹果。", pinyin: "{X} sòng gěi {Y} yí ge píngguǒ.", ja: "{X}が{Y}にりんごを一つあげた。", en: "{X} gave {Y} an apple.", icon: "🍎", labelJa: "りんご", labelEn: "apple" },
  { id: "t:bi-gao", grammarId: "g:bi", frame: "comparison", groups: ["people"], hanzi: "{X}比{Y}高。", pinyin: "{X} bǐ {Y} gāo.", ja: "{X}は{Y}より背が高い。", en: "{X} is taller than {Y}.", icon: "📏", labelJa: "背が高い", labelEn: "taller" },
  { id: "t:bi-da", grammarId: "g:bi", frame: "comparison", groups: ["animals"], hanzi: "{X}比{Y}大。", pinyin: "{X} bǐ {Y} dà.", ja: "{X}は{Y}より大きい。", en: "{X} is bigger than {Y}.", icon: "🔍", labelJa: "大きい", labelEn: "bigger" },
  { id: "t:meiyou-gao", grammarId: "g:meiyou", frame: "comparison", groups: ["people"], hanzi: "{Y}没有{X}高。", pinyin: "{Y} méiyǒu {X} gāo.", ja: "{Y}は{X}ほど背が高くない。", en: "{Y} is not as tall as {X}.", icon: "📏", labelJa: "背が高い", labelEn: "taller" },
  { id: "t:meiyou-da", grammarId: "g:meiyou", frame: "comparison", groups: ["animals"], hanzi: "{Y}没有{X}大。", pinyin: "{Y} méiyǒu {X} dà.", ja: "{Y}は{X}ほど大きくない。", en: "{Y} is not as big as {X}.", icon: "🔍", labelJa: "大きい", labelEn: "bigger" },
  { id: "t:rang-maicai", grammarId: "g:rang", frame: "causative", groups: ["people"], hanzi: "{X}让{Y}去买菜。", pinyin: "{X} ràng {Y} qù mǎi cài.", ja: "{X}は{Y}に買い物に行かせた。", en: "{X} has {Y} go grocery shopping.", icon: "🛒", labelJa: "買い物", labelEn: "shopping" },
  { id: "t:rang-zuoye", grammarId: "g:rang", frame: "causative", groups: ["people"], hanzi: "{X}让{Y}写作业。", pinyin: "{X} ràng {Y} xiě zuòyè.", ja: "{X}は{Y}に宿題をさせる。", en: "{X} makes {Y} do homework.", icon: "📓", labelJa: "宿題", labelEn: "homework" },
];
