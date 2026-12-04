<template>
  <section class="task">
    <p class="prompt">{{ item.stimulus === "kanji" ? t("task.readChoose") : t("task.listenChoose") }}</p>
    <div class="stimulus">
      <template v-if="item.stimulus === 'audio'">
        <ButtonPlay :is-playing="playback.isPlaying.value" @play="play" />
        <p v-if="item.showPinyin || supports.includes('pinyin') || result" class="pinyin">{{ pinyin }}</p>
        <p v-if="result" class="hanzi">{{ item.hanzi }}</p>
      </template>
      <p v-else class="hanzi hanzi-large">{{ item.hanzi }}</p>
    </div>
    <div class="grid-options">
      <button v-for="option in item.options" :key="option.wordId" type="button" class="option option-picture" :class="classifyOption(option.wordId)" :disabled="!!result" @click="choose(option.wordId)">
        <span class="emoji">{{ option.emoji }}</span>
        <span class="label">{{ locale === "ja" ? option.meaningJa : option.meaningEn }}</span>
      </button>
    </div>
    <div v-if="!result" class="row-actions">
      <button v-if="canHint" type="button" class="button-text" @click="supports.push('pinyin')">{{ t("task.hintPinyin") }}</button>
      <button type="button" class="button-text" @click="choose('')">{{ t("task.dontKnow") }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import ButtonPlay from "./ButtonPlay.vue";
import { usePlayback } from "../Composables/UsePlayback";
import type { ItemPictureChoice, PayloadAnswer } from "../Domain/ItemTask";
import { formatPinyin } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T1 and assessment task: hear (or read) a word and choose its picture. */
export default defineComponent({
  name: "TaskPictureChoice",
  components: { ButtonPlay },
  props: {
    item: { type: Object as PropType<ItemPictureChoice>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t, locale } = useI18n();
    const playback = usePlayback();
    const supports = ref<string[]>([]);
    const chosen = ref<string | null>(null);
    const pinyin = computed(() => formatPinyin(props.item.syllables, " "));
    const canHint = computed(() => props.item.stimulus === "audio" && !props.item.showPinyin && !props.item.isAssessment && !supports.value.includes("pinyin"));
    const play = (): Promise<void> => playback.playAudio(props.item.audioText, props.item.slotSpeaker, props.item.speed);
    const choose = (wordId: string): void => {
      chosen.value = wordId;
      emit("answer", { answer: wordId, replays: playback.count.value, supportsUsed: [...supports.value], speakerId: playback.speakerId.value });
    };
    const classifyOption = (wordId: string): Record<string, boolean> => ({
      "is-correct": !!props.result && wordId === props.item.wordId,
      "is-wrong": !!props.result && wordId === chosen.value && wordId !== props.item.wordId,
    });
    onMounted(() => {
      if (props.item.stimulus === "audio") void play();
    });
    return { t, locale, playback, supports, pinyin, canHint, play, choose, classifyOption };
  },
});
</script>

<style scoped>
.option-picture {
  flex-direction: column;
  min-height: 108px;
}
.option-picture .emoji {
  font-size: 2.6rem;
  line-height: 1.2;
}
.option-picture .label {
  font-size: 0.85rem;
}
.hanzi-large {
  font-size: 3.6rem;
}
</style>
