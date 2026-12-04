<template>
  <section class="task">
    <p class="prompt">{{ t("task.roleChoose") }}</p>
    <div class="stimulus">
      <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
      <p v-if="item.showHanzi || supports.includes('hanzi') || result" class="sentence-hanzi">{{ item.hanzi }}</p>
      <p v-if="item.showPinyin || supports.includes('pinyin') || result" class="pinyin">{{ item.pinyin }}</p>
      <p v-if="result" class="translation">{{ locale === "ja" ? item.ja : item.en }}</p>
    </div>
    <div class="list-options">
      <button v-for="(diagram, i) in item.options" :key="i" type="button" class="option" :class="classifyOption(i)" :disabled="!!result" @click="choose(i)">
        <DiagramRole :diagram="diagram" />
      </button>
    </div>
    <div v-if="!result" class="row-actions">
      <button v-if="!item.showPinyin && !supports.includes('pinyin') && !item.isAssessment" type="button" class="button-text" @click="supports.push('pinyin')">{{ t("task.hintPinyin") }}</button>
      <button v-else-if="!item.showHanzi && !supports.includes('hanzi') && !item.isAssessment" type="button" class="button-text" @click="supports.push('hanzi')">{{ t("task.hintText") }}</button>
      <button type="button" class="button-text" @click="emitAnswer('')">{{ t("task.dontKnow") }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import DiagramRole from "./DiagramRole.vue";
import { usePlayback } from "../Composables/UsePlayback";
import type { ItemRoleChoice, PayloadAnswer } from "../Domain/ItemTask";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T6: understand who does what to whom from word order and function words, then pick the matching diagram. */
export default defineComponent({
  name: "TaskRoleChoice",
  components: { ButtonPlay, DiagramRole },
  props: {
    item: { type: Object as PropType<ItemRoleChoice>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t, locale } = useI18n();
    const playback = usePlayback();
    const supports = ref<string[]>([]);
    const chosen = ref<number | null>(null);
    const play = (): Promise<void> => playback.playAudio(props.item.hanzi, props.item.slotSpeaker, props.item.speed);
    const emitAnswer = (answer: string): void => emit("answer", { answer, replays: playback.count.value, supportsUsed: [...supports.value], speakerId: playback.speakerId.value });
    const choose = (index: number): void => {
      chosen.value = index;
      emitAnswer(String(index));
    };
    const classifyOption = (index: number): Record<string, boolean> => ({
      "is-correct": !!props.result && index === props.item.answerIndex,
      "is-wrong": !!props.result && index === chosen.value && index !== props.item.answerIndex,
    });
    onMounted(() => void play());
    return { t, locale, playback, supports, play, choose, emitAnswer, classifyOption };
  },
});
</script>

<style scoped>
.sentence-hanzi {
  font-size: 1.6rem;
  margin: 8px 0 0;
}
.translation {
  color: var(--color-muted);
  margin: 4px 0 0;
}
</style>
