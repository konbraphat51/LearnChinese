<template>
  <section class="task card-intro">
    <p class="prompt">{{ t("task.introTitle") }}</p>
    <div class="stimulus">
      <span class="emoji-large">{{ word.emoji }}</span>
      <p class="meaning">{{ locale === "ja" ? word.meaningJa : word.meaningEn }}</p>
      <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
      <p class="pinyin">{{ pinyin }}</p>
      <p class="note">{{ t("task.introBody") }}</p>
    </div>
    <button type="button" class="button-primary button-wide" @click="$emit('done', playback.count.value)">{{ t("task.continue") }}</button>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import { usePlayback } from "../Composables/UsePlayback";
import { useLearner } from "../Composables/UseLearner";
import type { ItemIntro } from "../Domain/ItemTask";
import { formatPinyin } from "../Domain/Pinyin";

/** Audio-first presentation of a new word: sound, picture, meaning and pinyin, but no characters yet. */
export default defineComponent({
  name: "CardIntro",
  components: { ButtonPlay },
  props: {
    item: { type: Object as PropType<ItemIntro>, required: true },
  },
  emits: { done: (replays: number) => replays >= 0 },
  setup(props) {
    const { t, locale } = useI18n();
    const { catalog } = useLearner();
    const playback = usePlayback();
    const word = computed(() => catalog.getWord(props.item.wordId));
    const pinyin = computed(() => formatPinyin(word.value.syllables, " "));
    const play = (): Promise<void> => playback.playAudio(word.value.hanzi, props.item.slotSpeaker, props.item.speed);
    onMounted(() => void play());
    return { t, locale, playback, word, pinyin, play };
  },
});
</script>

<style scoped>
.emoji-large {
  font-size: 4.5rem;
  line-height: 1.1;
}
.meaning {
  font-size: 1.3rem;
  font-weight: 600;
}
.note {
  font-size: 0.85rem;
  color: var(--color-muted);
}
</style>
