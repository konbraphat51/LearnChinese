<template>
  <section class="task">
    <p class="prompt">{{ t("task.pinyinInput") }}</p>
    <div class="stimulus">
      <span class="emoji-large">{{ item.emoji }}</span>
      <p class="meaning">{{ locale === "ja" ? item.meaningJa : item.meaningEn }}</p>
      <p v-if="shape" class="shape">{{ shape }}</p>
    </div>
    <form class="form-pinyin" @submit.prevent="submit">
      <input ref="input" v-model="text" class="input-pinyin" :class="{ 'is-correct': result?.correct, 'is-wrong': result && !result.correct }" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" :placeholder="t('task.pinyinPlaceholder')" :readonly="!!result" />
      <div v-if="!result" class="keys-tone">
        <button v-for="key in keys" :key="key" type="button" class="key" @click="insertKey(key)">{{ key }}</button>
        <button type="button" class="key" aria-label="backspace" @click="text = text.slice(0, -1)">⌫</button>
      </div>
      <div v-if="!result" class="row-actions">
        <button type="button" class="button-text" :disabled="hintStage >= 2" @click="useHint">{{ hintStage === 0 ? t("task.hintInitials") : t("task.hintAudio") }}</button>
        <button type="button" class="button-text" @click="giveUp">{{ t("task.dontKnow") }}</button>
        <button type="submit" class="button-primary" :disabled="text.trim() === ''">{{ t("task.submit") }}</button>
      </div>
    </form>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { usePlayback } from "../Composables/UsePlayback";
import type { ItemPinyinInput, PayloadAnswer } from "../Domain/ItemTask";
import { parseSyllable } from "../Domain/Pinyin";
import type { ScoreAnswer } from "../Domain/ScorerTask";

/** T3: recall a word's sound from its meaning and type pinyin with tone numbers. */
export default defineComponent({
  name: "TaskPinyinInput",
  props: {
    item: { type: Object as PropType<ItemPinyinInput>, required: true },
    result: { type: Object as PropType<ScoreAnswer | null>, default: null },
  },
  emits: { answer: (payload: PayloadAnswer) => !!payload },
  setup(props, { emit }) {
    const { t, locale } = useI18n();
    const playback = usePlayback();
    const text = ref("");
    const input = ref<HTMLInputElement | null>(null);
    const hintStage = ref(0);
    const supports = ref<string[]>([]);
    const keys = ["1", "2", "3", "4", "0", "ü"];
    // L1 shows first letters, L2 shows syllable count, L3+ shows nothing (support fading).
    const shape = computed(() => {
      const showInitials = props.item.supportLevel <= 1 || hintStage.value >= 1;
      if (showInitials) return props.item.syllables.map((s) => `${parseSyllable(s).base.charAt(0)}${"_".repeat(Math.max(0, parseSyllable(s).base.length - 1))}`).join(" ");
      if (props.item.supportLevel === 2) return t("task.syllables", { n: props.item.syllables.length });
      return "";
    });
    const insertKey = (key: string): void => {
      text.value += key === "ü" ? "v" : key;
      input.value?.focus();
    };
    const useHint = (): void => {
      if (hintStage.value === 0) supports.value.push("initials");
      else {
        supports.value.push("audio");
        void playback.playAudio(props.item.hanzi, props.item.slotSpeaker, props.item.speed);
      }
      hintStage.value += 1;
    };
    const emitAnswer = (answer: string): void => emit("answer", { answer, replays: playback.count.value, supportsUsed: [...supports.value], speakerId: playback.speakerId.value });
    const submit = (): void => {
      if (text.value.trim() !== "" && !props.result) emitAnswer(text.value);
    };
    const giveUp = (): void => emitAnswer("");
    onMounted(() => input.value?.focus());
    return { t, locale, text, input, hintStage, keys, shape, insertKey, useHint, submit, giveUp };
  },
});
</script>

<style scoped>
.emoji-large {
  font-size: 4rem;
  line-height: 1.1;
}
.meaning {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 4px 0;
}
.shape {
  font-family: ui-monospace, monospace;
  letter-spacing: 0.15em;
  color: var(--color-muted);
  margin: 0;
}
.form-pinyin {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.input-pinyin {
  font-size: 1.6rem;
  padding: 12px 14px;
  border-radius: var(--radius);
  border: 2px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: center;
}
.input-pinyin.is-correct {
  border-color: var(--color-correct);
}
.input-pinyin.is-wrong {
  border-color: var(--color-wrong);
}
.keys-tone {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}
.key {
  min-height: 48px;
  font-size: 1.2rem;
  border-radius: 10px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-text);
}
</style>
