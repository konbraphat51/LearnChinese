<template>
  <div class="diagram" :class="`frame-${diagram.frame}`">
    <div class="actor" :class="{ 'is-greater': diagram.frame === 'comparison' }">
      <span class="emoji">{{ first?.emoji }}</span>
      <span class="name">{{ nameOf(first) }}</span>
    </div>
    <div class="relation">
      <span class="icon">{{ diagram.frame === "causative" ? "👉" : diagram.icon }}</span>
      <span class="arrow">{{ diagram.frame === "comparison" ? ">" : "→" }}</span>
      <span class="label">{{ locale === "ja" ? diagram.labelJa : diagram.labelEn }}</span>
    </div>
    <div class="actor" :class="{ 'is-lesser': diagram.frame === 'comparison' }">
      <span class="emoji"
        >{{ second?.emoji }}<span v-if="diagram.frame === 'causative'" class="badge">{{ diagram.icon }}</span></span
      >
      <span class="name">{{ nameOf(second) }}</span>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import type { Participant } from "../Content/GrammarPoints";
import type { DiagramRole } from "../Domain/ItemTask";
import { useLearner } from "../Composables/UseLearner";

/** Draws a semantic-role diagram: who does what to whom, which way an object moves, or who has more of a quality. */
export default defineComponent({
  name: "DiagramRole",
  props: {
    diagram: { type: Object as PropType<DiagramRole>, required: true },
  },
  setup(props) {
    const { locale } = useI18n();
    const { catalog } = useLearner();
    const first = computed(() => catalog.participants.find((p) => p.id === props.diagram.idFirst));
    const second = computed(() => catalog.participants.find((p) => p.id === props.diagram.idSecond));
    const nameOf = (p: Participant | undefined): string => (p ? (locale.value === "ja" ? p.nameJa : p.nameEn.replace(/^the /, "")) : "");
    return { first, second, nameOf, locale };
  },
});
</script>

<style scoped>
.diagram {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 4px;
  width: 100%;
}
.actor {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.emoji {
  font-size: 2.4rem;
  line-height: 1.1;
  position: relative;
}
.is-greater .emoji {
  font-size: 3.2rem;
}
.is-lesser .emoji {
  font-size: 1.8rem;
}
.badge {
  position: absolute;
  right: -0.6em;
  bottom: -0.2em;
  font-size: 0.55em;
}
.name {
  font-size: 0.8rem;
  color: var(--color-muted);
}
.relation {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 64px;
}
.relation .icon {
  font-size: 1.5rem;
}
.relation .arrow {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--color-primary);
  line-height: 1;
}
.relation .label {
  font-size: 0.75rem;
  color: var(--color-muted);
}
</style>
