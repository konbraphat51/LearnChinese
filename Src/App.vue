<template>
  <div class="app" :class="{ 'is-focus': isFocus }">
    <header v-if="!isFocus" class="app-header">
      <h1>{{ t("app.title") }}</h1>
      <p class="tagline">{{ t("app.tagline") }}</p>
    </header>
    <main class="app-main">
      <p v-if="status.errorLoad" class="error">{{ status.errorLoad }}</p>
      <RouterView v-if="status.isLoaded" :key="String(route.name)" />
    </main>
    <nav v-if="!isFocus" class="app-nav">
      <RouterLink v-for="link in links" :key="link.name" :to="{ name: link.name }" class="nav-link">
        <span class="nav-icon" aria-hidden="true">{{ link.icon }}</span>
        <span>{{ t(`nav.${link.label}`) }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { useLearner } from "./Composables/UseLearner";

/** Root layout: header, routed view and bottom navigation (hidden during practice). */
export default defineComponent({
  name: "App",
  setup() {
    const { t, locale } = useI18n();
    const route = useRoute();
    const { status, settings, loadLearner } = useLearner();
    locale.value = settings.locale;
    const isFocus = computed(() => route.meta.isFocus === true);
    const links = [
      { name: "home", label: "home", icon: "🏠" },
      { name: "stats", label: "stats", icon: "📈" },
      { name: "words", label: "words", icon: "📚" },
      { name: "settings", label: "settings", icon: "⚙️" },
    ];
    onMounted(() => void loadLearner());
    return { t, route, status, isFocus, links };
  },
});
</script>

<style scoped>
.app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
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
.app-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--color-surface);
  border-top: 1px solid var(--color-line);
  padding-bottom: env(safe-area-inset-bottom);
}
.nav-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
  font-size: 0.72rem;
  color: var(--color-muted);
  text-decoration: none;
}
.nav-link.router-link-exact-active {
  color: var(--color-primary);
  font-weight: 600;
}
.nav-icon {
  font-size: 1.3rem;
}
.error {
  color: var(--color-wrong);
}
</style>
