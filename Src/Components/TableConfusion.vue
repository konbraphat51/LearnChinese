<template>
  <table class="table-confusion">
    <caption>
      {{
        caption
      }}
    </caption>
    <thead>
      <tr>
        <th />
        <th v-for="g in tones" :key="g">{{ g }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="e in tones" :key="e">
        <th>{{ e }}</th>
        <td v-for="g in tones" :key="g" :class="{ diagonal: e === g }" :style="{ '--share': share(e, g) }">{{ matrix.counts[e - 1]?.[g - 1] || "" }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import type { MatrixConfusionTone } from "../Domain/MatrixConfusion";

/** Heat-map table of a tone confusion matrix (tones 1–4 plus neutral). */
export default defineComponent({
  name: "TableConfusion",
  props: {
    matrix: { type: Object as PropType<MatrixConfusionTone>, required: true },
    caption: { type: String, required: true },
  },
  setup(props) {
    const tones = [1, 2, 3, 4, 5];
    const share = (e: number, g: number): number => {
      const row = props.matrix.counts[e - 1] ?? [];
      const total = row.reduce((s, c) => s + c, 0);
      return total === 0 ? 0 : (row[g - 1] ?? 0) / total;
    };
    return { tones, share };
  },
});
</script>

<style scoped>
.table-confusion {
  border-collapse: collapse;
  width: 100%;
  font-variant-numeric: tabular-nums;
  margin-bottom: 12px;
}
caption {
  text-align: left;
  font-size: 0.8rem;
  color: var(--color-muted);
  padding-bottom: 4px;
}
th,
td {
  text-align: center;
  padding: 6px 0;
  font-size: 0.85rem;
  border: 1px solid var(--color-line);
}
td {
  background: color-mix(in srgb, var(--color-wrong) calc(var(--share) * 70%), transparent);
}
td.diagonal {
  background: color-mix(in srgb, var(--color-correct) calc(var(--share) * 50%), transparent);
}
</style>
