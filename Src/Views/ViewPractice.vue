<template>
  <div class="view-practice">
    <p v-if="items.length === 0 && !isFinished" class="empty">{{ t("session.empty") }}</p>
    <RunnerTask v-else-if="!isFinished" :items="items" :session-id="sessionId" @finished="finish" @quit="goHome" />
    <PanelReflection v-else :events="eventsSession" :session-id="sessionId" @home="goHome" />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import PanelReflection from "../Components/PanelReflection.vue";
import RunnerTask from "../Components/RunnerTask.vue";
import { useLearner } from "../Composables/UseLearner";
import { BuilderAssessment } from "../Domain/BuilderAssessment";
import { BuilderSession } from "../Domain/BuilderSession";
import type { ItemTask } from "../Domain/ItemTask";
import { createId, createRandom } from "../Domain/Random";
import type { EventResponse } from "../Domain/Types";

/** Practice screen for a session, the initial diagnosis or an assessment. */
export default defineComponent({
  name: "ViewPractice",
  components: { PanelReflection, RunnerTask },
  props: {
    mode: { type: String as () => "session" | "diagnosis" | "assessment", required: true },
  },
  setup(props) {
    const { t } = useI18n();
    const router = useRouter();
    const { catalog, model, settings } = useLearner();
    const random = createRandom(Date.now());
    const sessionId = `${props.mode}-${createId(random)}`;
    const now = Date.now();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    let plan: ItemTask[];
    if (props.mode === "diagnosis") plan = new BuilderAssessment(catalog, model.value, random).buildDiagnosis();
    else if (props.mode === "assessment") plan = new BuilderAssessment(catalog, model.value, random).buildAssessment();
    else plan = new BuilderSession(catalog, model.value, random).buildSession(now, midnight.getTime(), { newPerDay: settings.newPerDay, reviewsMax: settings.reviewsMax });
    const items = shallowRef<ItemTask[]>(plan);
    const isFinished = ref(false);
    const eventsSession = shallowRef<EventResponse[]>([]);
    const finish = (events: EventResponse[]): void => {
      eventsSession.value = [...events];
      isFinished.value = true;
    };
    const goHome = (): void => void router.push({ name: "home" });
    return { t, items, sessionId, isFinished, eventsSession, finish, goHome };
  },
});
</script>

<style scoped>
.empty {
  text-align: center;
  padding: 40px 0;
}
</style>
