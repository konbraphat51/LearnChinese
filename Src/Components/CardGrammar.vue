<template>
  <section class="task card-grammar">
    <p class="prompt">{{ t("grammar.title") }}</p>
    <h2 class="title">{{ locale === "ja" ? point.titleJa : point.titleEn }}</h2>
    <p class="pattern">
      <span class="pattern-label">{{ t("grammar.pattern") }}</span>
      {{ point.pattern }}
    </p>
    <p class="explanation">{{ locale === "ja" ? point.explanationJa : point.explanationEn }}</p>
    <button type="button" class="button-primary button-wide" @click="$emit('done', 0)">{{ t("task.continue") }}</button>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { useLearner } from "../Composables/UseLearner";
import type { ItemGrammarInfo } from "../Domain/ItemTask";

/** Short explicit explanation shown before the first contrast tasks of a grammar point. */
export default defineComponent({
  name: "CardGrammar",
  props: {
    item: { type: Object as PropType<ItemGrammarInfo>, required: true },
  },
  emits: { done: (replays: number) => replays >= 0 },
  setup(props) {
    const { t, locale } = useI18n();
    const { catalog } = useLearner();
    const point = computed(() => catalog.getGrammarPoint(props.item.grammarId));
    return { t, locale, point };
  },
});
</script>

<style scoped>
.title {
  font-size: 1.3rem;
  margin: 0;
}
.pattern {
  background: var(--color-surface-variant);
  padding: 12px;
  border-radius: var(--radius);
  font-size: 1.1rem;
}
.pattern-label {
  display: block;
  font-size: 0.75rem;
  color: var(--color-muted);
}
.explanation {
  line-height: 1.7;
}
</style>
