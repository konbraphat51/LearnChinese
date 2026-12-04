<template>
  <aside class="feedback" :class="result.correct ? 'is-correct' : 'is-wrong'" aria-live="polite">
    <p class="verdict">{{ result.correct ? t("task.correct") : t("task.incorrect") }}</p>
    <div v-if="word" class="word">
      <ButtonPlay is-small :is-playing="playback.isPlaying.value" @play="replay" />
      <div>
        <p class="word-main">
          <span class="hanzi-inline">{{ word.hanzi }}</span>
          <span class="pinyin">{{ pinyin }}</span>
        </p>
        <p class="meaning">{{ word.emoji }} {{ locale === "ja" ? word.meaningJa : word.meaningEn }}</p>
        <p v-if="sandhi" class="detail">{{ t("task.sandhi", { realized: sandhi }) }}</p>
        <p v-if="item.kind === 'pinyinInput' && !result.correct && result.response" class="detail">{{ t("task.yourAnswer", { answer: formatGiven(result.response) }) }}</p>
        <p v-if="word.homographClass !== 'none'" class="detail">
          <span class="chip">{{ t(`homograph.${word.homographClass}`) }}</span>
          {{ t("task.japaneseForm", { form: word.japaneseForm }) }}
        </p>
        <p v-if="note" class="detail note">{{ note }}</p>
      </div>
    </div>
    <button type="button" class="button-primary button-wide" @click="$emit('next')">{{ t("task.next") }}</button>
  </aside>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import { usePlayback } from "../Composables/UsePlayback";
import { useLearner } from "../Composables/UseLearner";
import type { ItemTask } from "../Domain/ItemTask";
import { applySandhi, formatPinyin } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** Shows correctness and re-links sound, characters and meaning after every answer (characters are always revealed here). */
export default defineComponent({
  name: "PanelFeedback",
  components: { ButtonPlay },
  props: {
    item: { type: Object as PropType<ItemTask>, required: true },
    result: { type: Object as PropType<ScoreAnswer>, required: true },
  },
  emits: ["next"],
  setup(props) {
    const { t, locale } = useI18n();
    const { catalog } = useLearner();
    const playback = usePlayback();
    const word = computed(() => ("wordId" in props.item ? catalog.findWord(props.item.wordId) : undefined));
    const pinyin = computed(() => (word.value ? formatPinyin(word.value.syllables, " ") : ""));
    const sandhi = computed(() => {
      if (!word.value) return "";
      const realized = applySandhi(word.value.syllables, word.value.hanzi);
      return realized.join() === word.value.syllables.join() ? "" : formatPinyin(realized, " ");
    });
    const note = computed(() => (word.value ? (locale.value === "ja" ? word.value.noteJa : word.value.noteEn) : ""));
    const replay = (): void => {
      if (word.value) void playback.playAudio(word.value.hanzi, "trained", 0.85);
    };
    const formatGiven = (response: string): string => formatPinyin(response.split(" "), " ");
    return { t, locale, playback, word, pinyin, sandhi, note, replay, formatGiven };
  },
});
</script>

<style scoped>
.feedback {
  border-radius: var(--radius);
  padding: 14px;
  margin-top: 14px;
  border: 2px solid;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--color-surface);
}
.is-correct {
  border-color: var(--color-correct);
}
.is-wrong {
  border-color: var(--color-wrong);
}
.verdict {
  margin: 0;
  font-weight: 700;
}
.is-correct .verdict {
  color: var(--color-correct);
}
.is-wrong .verdict {
  color: var(--color-wrong);
}
.word {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.word p {
  margin: 2px 0;
}
.word-main {
  display: flex;
  gap: 10px;
  align-items: baseline;
}
.word-main .pinyin {
  margin: 0;
}
.detail {
  font-size: 0.85rem;
}
.note {
  color: var(--color-muted);
}
</style>
