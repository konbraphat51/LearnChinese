<template>
  <div class="view-words">
    <div class="filters">
      <button v-for="f in filters" :key="f" type="button" class="chip chip-button" :class="{ 'is-active': filter === f }" @click="filter = f">{{ f === "all" ? t("words.filterAll") : t(`homograph.${f}`) }}</button>
    </div>
    <ul class="list-words">
      <li v-for="word in wordsShown" :key="word.id" class="row-word">
        <span class="emoji">{{ word.emoji }}</span>
        <div class="main">
          <p class="line">
            <span class="hanzi-inline">{{ word.hanzi }}</span>
            <span class="pinyin-small">{{ formatPinyin(word.syllables, " ") }}</span>
            <span class="level">HSK {{ word.hskLevel }}</span>
          </p>
          <p class="meaning">
            {{ locale === "ja" ? word.meaningJa : word.meaningEn }} <span class="class">· {{ t(`homograph.${word.homographClass}`) }}</span>
          </p>
          <p class="edges">
            <span v-for="kind in kinds" :key="kind" class="edge" :title="t(`words.edge.${kind}`)">{{ kind }} {{ describeEdge(word.id, kind) }}</span>
          </p>
        </div>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useLearner } from "../Composables/UseLearner";
import { formatPinyin } from "../Domain/Pinyin";
import { classesHomograph, kindsEdge, type ClassHomograph, type KindEdge } from "../Domain/Types";

/** Word list with homograph class and per-skill-edge state (support level, due, known). */
export default defineComponent({
  name: "ViewWords",
  setup() {
    const { t, locale } = useI18n();
    const { catalog, model } = useLearner();
    const filter = ref<ClassHomograph | "all">("all");
    const filters: (ClassHomograph | "all")[] = ["all", ...classesHomograph];
    const wordsShown = computed(() => catalog.words.filter((w) => filter.value === "all" || w.homographClass === filter.value));
    const describeEdge = (wordId: string, kind: KindEdge): string => {
      const edge = model.value.getEdge(wordId, kind);
      if (!edge?.isEnabled && !edge?.isKnown) return t("words.off");
      if (edge.isKnown && !edge.card) return t("words.known");
      if (!edge.card || edge.countReviews === 0) return t("words.notStarted");
      return t("words.level", { n: edge.level });
    };
    return { t, locale, filter, filters, wordsShown, kinds: kindsEdge, describeEdge, formatPinyin };
  },
});
</script>

<style scoped>
.filters {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 8px;
}
.list-words {
  list-style: none;
  padding: 0;
  margin: 0;
}
.row-word {
  display: flex;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-line);
}
.emoji {
  font-size: 1.8rem;
}
.main {
  min-width: 0;
  flex: 1;
}
.main p {
  margin: 1px 0;
}
.line {
  display: flex;
  gap: 8px;
  align-items: baseline;
}
.pinyin-small {
  color: var(--color-primary);
}
.level,
.class {
  font-size: 0.75rem;
  color: var(--color-muted);
}
.meaning {
  font-size: 0.85rem;
}
.edges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: 0.7rem;
  color: var(--color-muted);
}

@media (min-width: 900px) {
  .filters {
    flex-wrap: wrap;
  }
  .list-words {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    column-gap: 24px;
  }
}
</style>
