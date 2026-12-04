<template>
  <section class="task">
    <p class="prompt">{{ t("task.toneSequence") }}</p>
    <div class="stimulus">
      <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
      <p v-if="item.showToneless && !result" class="pinyin">{{ toneless }}</p>
      <p v-if="result" class="pinyin">
        {{ marked }} <span class="hanzi-inline">{{ item.audioText }}</span>
      </p>
    </div>
    <div class="list-options">
      <button v-for="option in item.options" :key="option" type="button" class="option option-sequence" :class="classifyOption(option)" :disabled="!!result" @click="choose(option)">
        <span v-for="(tone, i) in option.split('-')" :key="i" class="cell">
          <IconTone :tone="Number(tone)" />
          <span class="number">{{ tone === "5" ? t("task.neutral") : tone }}</span>
        </span>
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
import type { ItemToneSequenceChoice, PayloadAnswer } from "../Domain/ItemTask";
import { formatPinyin, parseSyllable } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T2 (word): identify the tone pattern of a heard word. */
export default defineComponent({
  name: "TaskToneSequence",
  components: { ButtonPlay, IconTone },
  props: {
    item: { type: Object as PropType<ItemToneSequenceChoice>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t } = useI18n();
    const playback = usePlayback();
    const chosen = ref<string | null>(null);
    const toneless = computed(() => props.item.syllables.map((s) => parseSyllable(s).base.replace(/v/g, "ü")).join(" "));
    const marked = computed(() => formatPinyin(props.item.syllables, " "));
    const play = (): Promise<void> => playback.playAudio(props.item.audioText, props.item.slotSpeaker, props.item.speed);
    const choose = (option: string): void => {
      chosen.value = option;
      emit("answer", { answer: option, replays: playback.count.value, supportsUsed: [], speakerId: playback.speakerId.value });
    };
    const classifyOption = (option: string): Record<string, boolean> => ({
      "is-correct": !!props.result && props.item.answers.includes(option),
      "is-wrong": !!props.result && option === chosen.value && !props.item.answers.includes(option),
    });
    onMounted(() => void play());
    return { t, playback, toneless, marked, play, choose, classifyOption };
  },
});
</script>

<style scoped>
.option-sequence {
  justify-content: center;
  gap: 18px;
}
.cell {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
}
.number {
  font-size: 0.8rem;
  color: var(--color-muted);
}
</style>
