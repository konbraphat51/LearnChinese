<template>
  <svg class="icon-tone" viewBox="0 0 40 40" role="img" :aria-label="`${tone}`">
    <line x1="4" y1="6" x2="36" y2="6" class="guide" />
    <line x1="4" y1="34" x2="36" y2="34" class="guide" />
    <circle v-if="tone === 5" cx="20" cy="26" r="4" class="dot" />
    <path v-else :d="paths[tone]" class="contour" />
  </svg>
</template>

<script lang="ts">
import { defineComponent } from "vue";

/** Pitch contour icon for a tone (Chao tone-letter style). */
export default defineComponent({
  name: "IconTone",
  props: {
    tone: { type: Number, required: true },
  },
  setup() {
    const paths: Record<number, string> = {
      1: "M6 8 L34 8",
      2: "M6 22 L34 8",
      3: "M6 18 Q16 34 22 32 T34 14",
      4: "M6 8 L34 32",
    };
    return { paths };
  },
});
</script>

<style scoped>
.icon-tone {
  width: 2.2em;
  height: 2.2em;
}
.guide {
  stroke: var(--color-line);
  stroke-width: 1;
}
.contour {
  fill: none;
  stroke: currentColor;
  stroke-width: 4;
  stroke-linecap: round;
}
.dot {
  fill: currentColor;
}
</style>
