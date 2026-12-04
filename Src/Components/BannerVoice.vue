<template>
  <aside v-if="!hasVoice" class="banner-voice" role="alert">
    <strong>{{ t("voice.missingTitle") }}</strong>
    <p>{{ t("voice.missingBody") }}</p>
  </aside>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import { playerSpeech } from "../Services/PlayerSpeech";

/** Warns when no Mandarin text-to-speech voice is installed, with setup steps per platform. */
export default defineComponent({
  name: "BannerVoice",
  setup() {
    const { t } = useI18n();
    const hasVoice = computed(() => playerSpeech.hasVoiceMandarin);
    return { t, hasVoice };
  },
});
</script>

<style scoped>
.banner-voice {
  border: 1px solid var(--color-wrong);
  background: color-mix(in srgb, var(--color-wrong) 8%, var(--color-surface));
  border-radius: var(--radius);
  padding: 12px;
  font-size: 0.85rem;
}
.banner-voice p {
  margin: 4px 0 0;
  line-height: 1.6;
}
</style>
