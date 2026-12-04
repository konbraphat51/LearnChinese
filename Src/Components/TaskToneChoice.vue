<template>
  <section class="task">
    <p class="prompt">{{ t("task.toneChoose") }}</p>
    <div class="stimulus">
      <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
      <p v-if="result" class="pinyin">
        {{ marked }} <span class="hanzi-inline">{{ item.audioText }}</span>
      </p>
    </div>
    <div class="grid-options">
      <button v-for="tone in item.tones" :key="tone" type="button" class="option option-tone" :class="classifyOption(tone)" :disabled="!!result" @click="choose(String(tone))">
        <IconTone :tone="tone" />
        <span class="label">{{ t("task.tone", { n: tone }) }}</span>
        <span class="sub">{{ t(`tones.${tone}`) }}</span>
      </button>
    </div>
    <div v-if="!result" class="row-actions">
      <button type="button" class="button-text" @click="choose('')">{{ t("task.dontKnow") }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import IconTone from "./IconTone.vue";
import { usePlayback } from "../Composables/UsePlayback";
import type { ItemToneChoice, PayloadAnswer } from "../Domain/ItemTask";
import { convertSyllableToMarks } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T2 (single syllable): identify the tone of a heard syllable. */
export default defineComponent({
  name: "TaskToneChoice",
  components: { ButtonPlay, IconTone },
  props: {
    item: { type: Object as PropType<ItemToneChoice>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t } = useI18n();
    const playback = usePlayback();
    const chosen = ref<string | null>(null);
    const marked = computed(() => convertSyllableToMarks(`${props.item.base}${props.item.answer}`));
    const play = (): Promise<void> => playback.playAudio(props.item.audioText, props.item.slotSpeaker, props.item.speed);
    const choose = (tone: string): void => {
      chosen.value = tone;
      emit("answer", { answer: tone, replays: playback.count.value, supportsUsed: [], speakerId: playback.speakerId.value });
    };
    const classifyOption = (tone: number): Record<string, boolean> => ({
      "is-correct": !!props.result && tone === props.item.answer,
      "is-wrong": !!props.result && String(tone) === chosen.value && tone !== props.item.answer,
    });
    onMounted(() => void play());
    return { t, playback, marked, play, choose, classifyOption };
  },
});
</script>

<style scoped>
.option-tone {
  flex-direction: column;
}
.option-tone .sub {
  font-size: 0.75rem;
  color: var(--color-muted);
}
</style>
