<template>
  <div ref="root" class="runner">
    <header class="runner-header">
      <button type="button" class="button-text" @click="quit">{{ t("session.quit") }}</button>
      <span class="phase">{{ current ? t(`session.phase.${current.phase}`) : "" }}</span>
      <span class="count">{{ Math.min(index + 1, queue.length) }} / {{ queue.length }}</span>
    </header>
    <div class="bar-progress"><div class="bar-fill" :style="{ width: `${(index / Math.max(1, queue.length)) * 100}%` }" /></div>
    <template v-if="current">
      <CardIntro v-if="current.kind === 'intro'" :key="current.key" :item="current" @done="completeCard" />
      <CardGrammar v-else-if="current.kind === 'grammarInfo'" :key="current.key" :item="current" @done="completeCard" />
      <TaskPictureChoice v-else-if="current.kind === 'pictureChoice'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <TaskToneChoice v-else-if="current.kind === 'toneChoice'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <TaskToneSequence v-else-if="current.kind === 'toneSequenceChoice'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <TaskSegmentChoice v-else-if="current.kind === 'segmentChoice'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <TaskPinyinInput v-else-if="current.kind === 'pinyinInput'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <TaskRoleChoice v-else-if="current.kind === 'roleChoice'" :key="current.key" :item="current" :result="current.isAssessment ? null : result" @answer="submitAnswer" />
      <PanelFeedback v-if="result && !current.isAssessment" :item="current" :result="result" @next="advance" />
    </template>
    <p class="hint-keys">{{ t("session.shortcuts") }}</p>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import CardGrammar from "./CardGrammar.vue";
import CardIntro from "./CardIntro.vue";
import PanelFeedback from "./PanelFeedback.vue";
import TaskPictureChoice from "./TaskPictureChoice.vue";
import TaskPinyinInput from "./TaskPinyinInput.vue";
import TaskRoleChoice from "./TaskRoleChoice.vue";
import TaskSegmentChoice from "./TaskSegmentChoice.vue";
import TaskToneChoice from "./TaskToneChoice.vue";
import TaskToneSequence from "./TaskToneSequence.vue";
import { useLearner } from "../Composables/UseLearner";
import { useShortcutsTask } from "../Composables/UseShortcutsTask";
import { createEvent } from "../Domain/FactoryEvent";
import type { ItemTask, PayloadAnswer } from "../Domain/ItemTask";
import { scoreAnswer, type ScoreAnswer } from "../Domain/ScorerTask";
import type { EventResponse } from "../Domain/Types";

/** Distance (in items) at which a missed item is asked again within the session. */
const gapRetry = 3;

/** Runs a list of task items: renders each task, scores answers, logs events, schedules short-interval retries. */
export default defineComponent({
  name: "RunnerTask",
  components: { CardGrammar, CardIntro, PanelFeedback, TaskPictureChoice, TaskPinyinInput, TaskRoleChoice, TaskSegmentChoice, TaskToneChoice, TaskToneSequence },
  props: {
    items: { type: Array as PropType<ItemTask[]>, required: true },
    sessionId: { type: String, required: true },
  },
  emits: { finished: (events: EventResponse[]) => Array.isArray(events), quit: () => true },
  setup(props, { emit }) {
    const { t } = useI18n();
    const { model, settings, recordEvent } = useLearner();
    const queue = ref<ItemTask[]>([...props.items]);
    const index = ref(0);
    const result = ref<ScoreAnswer | null>(null);
    const timeShown = ref(Date.now());
    const eventsSession: EventResponse[] = [];
    const current = computed(() => queue.value[index.value]);
    const root = ref<HTMLElement | null>(null);
    useShortcutsTask(root);

    watch(current, () => {
      result.value = null;
      timeShown.value = Date.now();
    });

    const log = async (item: ItemTask, score: ScoreAnswer, payload: PayloadAnswer): Promise<void> => {
      const timestamp = Date.now();
      const event = createEvent(item, { ...score, latencyMs: timestamp - timeShown.value, replays: payload.replays, supportsUsed: payload.supportsUsed, speakerId: payload.speakerId }, { learnerId: settings.learnerId, sessionId: props.sessionId, condition: settings.condition, timestamp }, model.value);
      eventsSession.push(event);
      await recordEvent(event);
    };

    const advance = (): void => {
      if (index.value + 1 >= queue.value.length) {
        index.value = queue.value.length;
        emit("finished", eventsSession);
        return;
      }
      index.value += 1;
    };

    const submitAnswer = async (payload: PayloadAnswer): Promise<void> => {
      const item = current.value;
      if (!item || result.value) return;
      const score = scoreAnswer(item, payload.answer);
      result.value = score;
      await log(item, score, payload);
      // Errors are re-asked a few items later (practice only, once per item).
      if (score.correct === false && !item.isAssessment && item.phase !== "diagnosis" && item.attemptNo === 1) {
        const retry = { ...item, key: `${item.key}-r`, attemptNo: 2 };
        queue.value.splice(Math.min(queue.value.length, index.value + 1 + gapRetry), 0, retry);
      }
      // Assessments give no feedback, so they advance automatically.
      if (item.isAssessment) window.setTimeout(advance, 250);
    };

    const completeCard = async (replays: number): Promise<void> => {
      const item = current.value;
      if (!item) return;
      await log(item, scoreAnswer(item, ""), { answer: "", replays, supportsUsed: [], speakerId: "" });
      advance();
    };

    const quit = (): void => {
      if (window.confirm(t("session.quitConfirm"))) emit("quit");
    };

    return { t, root, queue, index, result, current, submitAnswer, completeCard, advance, quit };
  },
});
</script>

<style scoped>
.runner-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.phase {
  font-size: 0.85rem;
  color: var(--color-muted);
}
.count {
  font-variant-numeric: tabular-nums;
  font-size: 0.85rem;
}
.bar-progress {
  height: 6px;
  background: var(--color-surface-variant);
  border-radius: 3px;
  overflow: hidden;
  margin: 8px 0 16px;
}
.bar-fill {
  height: 100%;
  background: var(--color-primary);
  transition: width 0.3s;
}
.hint-keys {
  display: none;
  margin: 20px 0 0;
  text-align: center;
  font-size: 0.75rem;
  color: var(--color-muted);
}
@media (hover: hover) and (pointer: fine) {
  .hint-keys {
    display: block;
  }
}
</style>
