<template>
  <section class="reflection">
    <h2>{{ t("reflection.title") }}</h2>
    <ul class="list-facts">
      <li v-if="dissociation">{{ t("reflection.dissociation", { kanji: percent(dissociation.accuracyKanji), audio: percent(dissociation.accuracyAudio), gap: percent(dissociation.index) }) }}</li>
      <li v-if="summary.countHardFormats > 0">{{ t("reflection.hardTasks", { n: summary.countHardFormats }) }}</li>
      <li v-if="summary.toneWeak">{{ t("reflection.weakTone", { a: summary.toneWeak.expected, b: summary.toneWeak.given, n: summary.toneWeak.count }) }}</li>
      <li v-if="summary.segmentWeak">{{ t("reflection.weakSegment", { contrast: t(`contrast.${summary.segmentWeak.contrast}`), n: summary.segmentWeak.count }) }}</li>
      <li v-if="!summary.toneWeak && !summary.segmentWeak && !dissociation">{{ t("reflection.noWeak") }}</li>
      <li v-if="summary.transfer.total > 0">{{ t("reflection.transfer", { correct: summary.transfer.correct, total: summary.transfer.total }) }}</li>
    </ul>
    <button type="button" class="button-primary button-wide" @click="$emit('home')">{{ t("reflection.home") }}</button>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { useLearner } from "../Composables/UseLearner";
import { calculateDissociation } from "../Domain/CalculatorDissociation";
import { summarizeSession } from "../Domain/SummarySession";
import type { EventResponse } from "../Domain/Types";

/** End-of-session reflection: today's weak point and effort on hard formats (no raw score). */
export default defineComponent({
  name: "PanelReflection",
  props: {
    events: { type: Array as PropType<EventResponse[]>, required: true },
    sessionId: { type: String, required: true },
  },
  emits: ["home"],
  setup(props) {
    const { t } = useI18n();
    const { model } = useLearner();
    const summary = computed(() => summarizeSession(props.events));
    const dissociation = computed(() => {
      const record = model.value.assessments.get(props.sessionId);
      return record ? calculateDissociation(record) : null;
    });
    const percent = (value: number): number => Math.round(value * 100);
    return { t, summary, dissociation, percent };
  },
});
</script>

<style scoped>
.reflection {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 24px;
}
.list-facts {
  padding-left: 1.2em;
  line-height: 1.8;
}
</style>
