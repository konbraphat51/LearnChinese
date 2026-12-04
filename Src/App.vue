<template>
  <div class="app" :class="{ 'is-focus': isFocus }">
    <aside v-if="!isFocus" class="app-side">
      <header class="app-header">
        <h1>{{ t("app.title") }}</h1>
        <p class="tagline">{{ t("app.tagline") }}</p>
      </header>
      <BarNavigation />
    </aside>
    <main class="app-main">
      <p v-if="status.errorLoad" class="error">{{ status.errorLoad }}</p>
      <RouterView v-if="status.isLoaded" :key="String(route.name)" />
    </main>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import BarNavigation from "./Components/BarNavigation.vue";
import { useLearner } from "./Composables/UseLearner";

/** Root layout: header + navigation (bottom bar on phones, sidebar on wide screens) and the routed view; chrome is hidden during practice. */
export default defineComponent({
  name: "App",
  components: { BarNavigation },
  setup() {
    const { t, locale } = useI18n();
    const route = useRoute();
    const { status, settings, loadLearner } = useLearner();
    locale.value = settings.locale;
    const isFocus = computed(() => route.meta.isFocus === true);
    onMounted(() => void loadLearner());
    return { t, route, status, isFocus };
  },
});
</script>

<style scoped>
.app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
.app-side {
  display: contents;
}
.app-header {
  padding: calc(env(safe-area-inset-top) + 14px) 16px 4px;
  max-width: 560px;
  width: 100%;
  margin: 0 auto;
  box-sizing: border-box;
}
.app-header h1 {
  font-size: 1.3rem;
  margin: 0;
  color: var(--color-primary);
}
.tagline {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-muted);
}
.app-main {
  flex: 1;
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 12px 16px calc(env(safe-area-inset-bottom) + 84px);
  box-sizing: border-box;
}
.is-focus .app-main {
  padding-top: calc(env(safe-area-inset-top) + 10px);
  padding-bottom: calc(env(safe-area-inset-bottom) + 24px);
}
.error {
  color: var(--color-wrong);
}

@media (min-width: 900px) {
  .app:not(.is-focus) {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
  }
  .app-side {
    display: flex;
    flex-direction: column;
    gap: 20px;
    position: sticky;
    top: 0;
    height: 100dvh;
    padding: 24px 16px;
    box-sizing: border-box;
    background: var(--color-surface);
    border-right: 1px solid var(--color-line);
  }
  .app-header {
    padding: 0 14px;
    margin: 0;
  }
  .app-main {
    max-width: 1120px;
    padding: 28px 32px 40px;
  }
  .is-focus .app-main {
    max-width: 760px;
    padding-top: 32px;
  }
}
</style>
