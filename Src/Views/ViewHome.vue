<template>
  <div class="view-home">
    <BannerVoice />
    <section v-if="!model.isDiagnosed" class="card card-highlight">
      <h2>{{ t("home.diagnosisTitle") }}</h2>
      <p>{{ t("home.diagnosisBody") }}</p>
      <RouterLink class="button-primary button-wide" :to="{ name: 'diagnosis' }">{{ t("home.diagnosisStart") }}</RouterLink>
    </section>
    <section class="card" :class="{ 'card-highlight': model.isDiagnosed }">
      <h2>{{ t("home.sessionTitle") }}</h2>
      <p>{{ t("home.sessionBody", { due: countDue, fresh: countFresh }) }}</p>
      <RouterLink class="button-wide" :class="model.isDiagnosed ? 'button-primary' : 'button-secondary'" :to="{ name: 'session' }">{{ t("home.sessionStart") }}</RouterLink>
    </section>
    <section v-if="model.isDiagnosed" class="card">
      <h2>{{ t("home.assessmentTitle") }}</h2>
      <p>{{ t("home.assessmentBody") }}</p>
      <p v-if="isAssessmentDue" class="chip chip-accent">{{ t("home.assessmentDue") }}</p>
      <RouterLink class="button-secondary button-wide" :to="{ name: 'assessment' }">{{ t("home.assessmentStart") }}</RouterLink>
    </section>
    <section class="tiles">
      <div class="tile">
        <span class="tile-value">{{ model.wordsIntroduced.size }}</span>
        <span class="tile-label">{{ t("home.wordsLearned") }}</span>
      </div>
      <div class="tile">
        <span class="tile-value">{{ gapLatest }}</span>
        <span class="tile-label">{{ t("home.gapLatest") }}</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import BannerVoice from "../Components/BannerVoice.vue";
import { useLearner } from "../Composables/UseLearner";
import { calculateDissociation } from "../Domain/CalculatorDissociation";

/** Home screen: diagnosis prompt, today's session, assessment reminder and headline numbers. */
export default defineComponent({
  name: "ViewHome",
  components: { BannerVoice },
  setup() {
    const { t } = useI18n();
    const { model, settings } = useLearner();
    const countDue = computed(() => model.value.listEdgesDue(Date.now()).length);
    const countFresh = computed(() => {
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      return Math.max(0, settings.newPerDay - model.value.countIntroducedSince(midnight.getTime()));
    });
    const runsSorted = computed(() => [...model.value.assessments.values()].sort((a, b) => a.timestamp - b.timestamp));
    const gapLatest = computed(() => {
      const last = runsSorted.value[runsSorted.value.length - 1];
      return last ? `${Math.round(calculateDissociation(last).index * 100)} pt` : t("home.noData");
    });
    const isAssessmentDue = computed(() => {
      const last = runsSorted.value[runsSorted.value.length - 1];
      return !!last && Date.now() - last.timestamp > 7 * 86_400_000;
    });
    return { t, model, countDue, countFresh, gapLatest, isAssessmentDue };
  },
});
</script>

<style scoped>
.view-home {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.tile {
  background: var(--color-surface);
  border-radius: var(--radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-line);
}
.tile-value {
  font-size: 1.6rem;
  font-weight: 700;
}
.tile-label {
  font-size: 0.8rem;
  color: var(--color-muted);
}
</style>
