<template>
  <div class="view-settings">
    <section class="card">
      <label class="field">
        <span>{{ t("settings.language") }}</span>
        <select v-model="settings.locale" @change="save">
          <option value="en">English</option>
          <option value="ja">日本語</option>
        </select>
      </label>
      <label class="field">
        <span>{{ t("settings.newPerDay") }}</span>
        <input v-model.number="settings.newPerDay" type="number" min="0" max="30" @change="save" />
      </label>
      <label class="field">
        <span>{{ t("settings.reviewsMax") }}</span>
        <input v-model.number="settings.reviewsMax" type="number" min="4" max="60" @change="save" />
      </label>
    </section>

    <section class="card">
      <h2>{{ t("settings.voices") }}</h2>
      <p class="hint">{{ t("settings.voicesHint") }}</p>
      <div v-for="slot in slots" :key="slot" class="field field-voice">
        <span>{{ t(`settings.voice${slot.charAt(0).toUpperCase()}${slot.slice(1)}`) }}</span>
        <select v-model="settings.voices[slot]" @change="save">
          <option value="">{{ t("settings.voiceAuto") }}</option>
          <option v-for="voice in voices" :key="voice.uri" :value="voice.uri">{{ voice.name }} ({{ voice.lang }})</option>
        </select>
        <button type="button" class="button-secondary" @click="testVoice(slot)">{{ t("settings.voiceTest") }}</button>
      </div>
    </section>

    <section class="card">
      <h2>{{ t("settings.research") }}</h2>
      <label class="field">
        <span>{{ t("settings.learnerId") }}</span>
        <input :value="settings.learnerId" readonly />
      </label>
      <label class="field">
        <span>{{ t("settings.condition") }}</span>
        <input v-model.trim="settings.condition" type="text" @change="save" />
      </label>
      <p class="hint">{{ t("settings.conditionHint") }}</p>
      <button type="button" class="button-danger" @click="reset">{{ t("settings.reset") }}</button>
    </section>

    <section class="card">
      <h2>{{ t("settings.about") }}</h2>
      <p class="hint">{{ t("settings.aboutBody") }}</p>
      <p class="hint">v{{ version }}</p>
    </section>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useLearner } from "../Composables/UseLearner";
import { versionContent } from "../Content/CatalogContent";
import { ratesSpeech } from "../Domain/BuilderTask";
import type { SlotSpeaker } from "../Domain/ItemTask";
import { playerSpeech } from "../Services/PlayerSpeech";

/** Settings: language, daily load, voice slots, research labels and data reset. */
export default defineComponent({
  name: "ViewSettings",
  setup() {
    const { t, locale } = useI18n();
    const { settings, persistSettings, resetLearner } = useLearner();
    const voices = ref(playerSpeech.listVoices());
    const slots: SlotSpeaker[] = ["trained", "alternate", "heldout"];
    const save = (): void => {
      locale.value = settings.locale;
      persistSettings();
    };
    const testVoice = (slot: SlotSpeaker): void => void playerSpeech.speakText("你好，我们一起学习汉语吧。", slot, ratesSpeech[slot]);
    const reset = async (): Promise<void> => {
      if (window.confirm(t("settings.resetConfirm"))) await resetLearner();
    };
    return { t, settings, voices, slots, save, testVoice, reset, version: versionContent };
  },
});
</script>

<style scoped>
.view-settings {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
  font-size: 0.9rem;
}
.field input,
.field select {
  font-size: 1rem;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-text);
  min-width: 0;
}
.field-voice {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
}
.field-voice span {
  grid-column: 1 / -1;
}
.hint {
  font-size: 0.8rem;
  color: var(--color-muted);
  line-height: 1.6;
}
</style>
