<template>
  <button type="button" class="button-play" :class="{ 'is-playing': isPlaying, 'is-small': isSmall }" :aria-label="t('task.play')" @click="$emit('play')">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9v6h4l5 5V4L8 9H4z" />
      <path v-if="isPlaying" d="M16 7a7 7 0 0 1 0 10M18.5 4.5a10.5 10.5 0 0 1 0 15" class="wave" />
      <path v-else d="M16 9a4 4 0 0 1 0 6" class="wave" />
    </svg>
  </button>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";

/** Large round audio play button. */
export default defineComponent({
  name: "ButtonPlay",
  props: {
    isPlaying: { type: Boolean, default: false },
    isSmall: { type: Boolean, default: false },
  },
  emits: ["play"],
  setup() {
    const { t } = useI18n();
    return { t };
  },
});
</script>

<style scoped>
.button-play {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  border: none;
  background: var(--color-primary);
  color: var(--color-on-primary);
  display: grid;
  place-items: center;
  box-shadow: var(--shadow);
  transition: transform 0.1s;
}
.button-play:active {
  transform: scale(0.94);
}
.button-play.is-small {
  width: 48px;
  height: 48px;
}
.button-play svg {
  width: 55%;
  height: 55%;
  fill: currentColor;
}
.wave {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
.is-playing {
  animation: pulse 0.8s ease-in-out infinite alternate;
}
@keyframes pulse {
  to {
    box-shadow: 0 0 0 10px color-mix(in srgb, var(--color-primary) 20%, transparent);
  }
}
</style>
