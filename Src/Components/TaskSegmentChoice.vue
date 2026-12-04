<template>
  <section class="task">
    <p class="prompt">{{ t("task.segmentChoose") }}</p>
    <p class="hint-contrast">{{ t(`contrast.${item.contrast}`) }}</p>
    <div class="stimulus">
      <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
    </div>
    <div class="grid-options">
      <button v-for="option in item.options" :key="option.syllable" type="button" class="option option-syllable" :class="classifyOption(option.syllable)" :disabled="!!result" @click="choose(option.syllable)">
        <span class="pinyin-option">{{ mark(option.syllable) }}</span>
        <span v-if="result" class="hanzi-inline">{{ option.hanzi }}</span>
      </button>
    </div>
    <div v-if="!result" class="row-actions">
      <button type="button" class="button-text" @click="choose('')">{{ t("task.dontKnow") }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import { usePlayback } from "../Composables/UsePlayback";
import type { ItemSegmentChoice, PayloadAnswer } from "../Domain/ItemTask";
import { convertSyllableToMarks } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T2 (segment): tell apart syllables differing in aspiration, retroflexion, nasal coda or ü. */
export default defineComponent({
  name: "TaskSegmentChoice",
  components: { ButtonPlay },
  props: {
    item: { type: Object as PropType<ItemSegmentChoice>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t } = useI18n();
    const playback = usePlayback();
    const chosen = ref<string | null>(null);
    const play = (): Promise<void> => playback.playAudio(props.item.audioText, props.item.slotSpeaker, props.item.speed);
    const choose = (syllable: string): void => {
      chosen.value = syllable;
      emit("answer", { answer: syllable, replays: playback.count.value, supportsUsed: [], speakerId: playback.speakerId.value });
    };
    const classifyOption = (syllable: string): Record<string, boolean> => ({
      "is-correct": !!props.result && syllable === props.item.answer,
      "is-wrong": !!props.result && syllable === chosen.value && syllable !== props.item.answer,
    });
    onMounted(() => void play());
    return { t, playback, play, choose, classifyOption, mark: convertSyllableToMarks };
  },
});
</script>

<style scoped>
.hint-contrast {
  text-align: center;
  font-size: 0.8rem;
  color: var(--color-muted);
  margin-top: -8px;
}
.option-syllable {
  flex-direction: column;
  min-height: 88px;
}
.pinyin-option {
  font-size: 1.8rem;
  font-weight: 600;
}
</style>
