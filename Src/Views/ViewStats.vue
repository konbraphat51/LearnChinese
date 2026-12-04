<template>
  <div class="view-stats">
    <section class="card">
      <h2>{{ t("stats.gapTitle") }}</h2>
      <p class="explain">{{ t("stats.gapExplain") }}</p>
      <p v-if="runs.length === 0">{{ t("stats.noAssessment") }}</p>
      <div v-for="run in runs" :key="run.sessionId" class="run">
        <div class="run-head">
          <span>{{ formatDate(run.timestamp) }} · {{ t(`session.phase.${run.phase}`) }}</span>
          <span class="gap">{{ t("stats.gap") }} {{ percent(run.index) }} pt</span>
        </div>
        <div class="bar-row">
          <span class="bar-label">{{ t("stats.kanji") }}</span><span class="bar"><span class="bar-in bar-kanji" :style="{ width: `${percent(run.accuracyKanji)}%` }" /></span><span class="bar-value">{{ percent(run.accuracyKanji) }}%</span>
        </div>
        <div class="bar-row">
          <span class="bar-label">{{ t("stats.audio") }}</span><span class="bar"><span class="bar-in bar-audio" :style="{ width: `${percent(run.accuracyAudio)}%` }" /></span><span class="bar-value">{{ percent(run.accuracyAudio) }}%</span>
        </div>
      </div>
      <template v-if="latest">
        <h3>{{ t("stats.byClass") }}</h3>
        <table class="table-simple">
          <thead>
            <tr>
              <th />
              <th>{{ t("stats.kanji") }}</th>
              <th>{{ t("stats.audio") }}</th>
              <th>{{ t("stats.gap") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(stats, cls) in latest.byClass" :key="cls">
              <th>{{ t(`homograph.${cls}`) }} (n={{ stats?.count }})</th>
              <td>{{ percent(stats?.accuracyKanji ?? 0) }}%</td>
              <td>{{ percent(stats?.accuracyAudio ?? 0) }}%</td>
              <td>{{ percent(stats?.index ?? 0) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="latest.wordsDissociated.length > 0" class="dissociated">
          {{ t("stats.dissociatedWords") }}:
          <span v-for="id in latest.wordsDissociated" :key="id" class="hanzi-inline">{{ catalog.findWord(id)?.hanzi }}</span>
        </p>
      </template>
    </section>

    <section class="card">
      <h2>{{ t("stats.wordsTitle") }}</h2>
      <p>{{ t("stats.introduced") }}: {{ model.wordsIntroduced.size }} / {{ catalog.words.length }} · {{ t("stats.due") }}: {{ countDue }} · {{ t("stats.events") }}: {{ model.countEvents }}</p>
    </section>

    <section class="card">
      <h2>{{ t("stats.toneTitle") }}</h2>
      <TableConfusion :matrix="model.tonePerception" :caption="t('stats.tonePerception')" />
      <TableConfusion :matrix="model.toneProduction" :caption="t('stats.toneProduction')" />
    </section>

    <section class="card">
      <h2>{{ t("stats.segmentTitle") }}</h2>
      <table class="table-simple">
        <thead>
          <tr>
            <th />
            <th>{{ t("stats.perception") }}</th>
            <th>{{ t("stats.production") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in contrasts" :key="c">
            <th>{{ t(`contrast.${c}`) }}</th>
            <td>{{ formatAccuracy(model.segmentPerception.measureAccuracy(c), model.segmentPerception.stats[c].total) }}</td>
            <td>{{ formatAccuracy(model.segmentProduction.measureAccuracy(c), model.segmentProduction.stats[c].total) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="card">
      <h2>{{ t("stats.grammarTitle") }}</h2>
      <ul class="list-grammar">
        <li v-for="g in catalog.grammarPoints" :key="g.id">
          <span>{{ locale === "ja" ? g.titleJa : g.titleEn }}</span>
          <span class="chip" :class="grammarStatus(g.id) === 'mastered' ? 'chip-good' : ''">{{ t(`stats.${grammarStatus(g.id)}`) }}</span>
        </li>
      </ul>
    </section>

    <section class="card">
      <h2>{{ t("stats.exportTitle") }}</h2>
      <div class="row-buttons">
        <button type="button" class="button-secondary" @click="exportCsv">{{ t("stats.exportCsv") }}</button>
        <button type="button" class="button-secondary" @click="exportJson">{{ t("stats.exportJson") }}</button>
        <label class="button-secondary">
          {{ t("stats.importJson") }}
          <input type="file" accept="application/json,.json" hidden @change="importJson" />
        </label>
      </div>
      <p v-if="message" class="message">{{ message }}</p>
    </section>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import TableConfusion from "../Components/TableConfusion.vue";
import { useLearner } from "../Composables/UseLearner";
import { calculateDissociation } from "../Domain/CalculatorDissociation";
import { contrastsSegment } from "../Domain/Types";
import { convertEventsToCsv, convertEventsToJson, downloadText, parseEventsJson } from "../Services/ExporterEvent";

/** Progress screen: dissociation index history, confusion statistics, grammar mastery and data export. */
export default defineComponent({
  name: "ViewStats",
  components: { TableConfusion },
  setup() {
    const { t, locale } = useI18n();
    const { catalog, model, events, settings, replaceEvents } = useLearner();
    const message = ref("");
    const runs = computed(() => [...model.value.assessments.values()].sort((a, b) => a.timestamp - b.timestamp).map(calculateDissociation));
    const latest = computed(() => runs.value[runs.value.length - 1]);
    const countDue = computed(() => model.value.listEdgesDue(Date.now()).length);
    const percent = (value: number): number => Math.round(value * 100);
    const formatDate = (timestamp: number): string => new Date(timestamp).toLocaleDateString(locale.value);
    const formatAccuracy = (accuracy: number | null, total: number): string => (accuracy === null ? "—" : `${percent(accuracy)}% (n=${total})`);
    const grammarStatus = (id: string): "mastered" | "inProgress" | "notStarted" => {
      const state = model.value.grammar.get(id);
      if (state?.isMastered) return "mastered";
      return state?.card ? "inProgress" : "notStarted";
    };
    const stamp = (): string => new Date().toISOString().slice(0, 10);
    const exportCsv = (): void => downloadText(`learnchinese-${settings.learnerId}-${stamp()}.csv`, convertEventsToCsv(events.value), "text/csv");
    const exportJson = (): void => downloadText(`learnchinese-backup-${stamp()}.json`, convertEventsToJson(events.value), "application/json");
    const importJson = async (event: Event): Promise<void> => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        await replaceEvents(parseEventsJson(await file.text()));
        message.value = t("stats.importDone");
      } catch (error) {
        message.value = t("stats.importError", { error: String(error) });
      }
    };
    return { t, locale, catalog, model, runs, latest, countDue, contrasts: contrastsSegment, message, percent, formatDate, formatAccuracy, grammarStatus, exportCsv, exportJson, importJson };
  },
});
</script>

<style scoped>
.view-stats {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.explain {
  font-size: 0.85rem;
  color: var(--color-muted);
}
.run {
  margin: 10px 0;
}
.run-head {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}
.gap {
  font-weight: 700;
}
.bar-row {
  display: grid;
  grid-template-columns: 3.5em 1fr 3em;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
}
.bar {
  height: 10px;
  background: var(--color-surface-variant);
  border-radius: 5px;
  overflow: hidden;
}
.bar-in {
  display: block;
  height: 100%;
}
.bar-kanji {
  background: var(--color-muted);
}
.bar-audio {
  background: var(--color-primary);
}
.bar-value {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dissociated {
  font-size: 0.9rem;
  line-height: 1.8;
}
.dissociated .hanzi-inline {
  margin-right: 8px;
}
.list-grammar {
  list-style: none;
  padding: 0;
  margin: 0;
}
.list-grammar li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid var(--color-line);
  font-size: 0.9rem;
}
.row-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.message {
  font-size: 0.85rem;
}
</style>
