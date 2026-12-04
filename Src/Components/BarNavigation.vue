<template>
  <nav class="bar-navigation">
    <RouterLink v-for="link in links" :key="link.name" :to="{ name: link.name }" class="nav-link">
      <span class="nav-icon" aria-hidden="true">{{ link.icon }}</span>
      <span>{{ t(`nav.${link.name}`) }}</span>
    </RouterLink>
  </nav>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";

/** Top-level destinations shown in the navigation. */
const links = [
  { name: "home", icon: "🏠" },
  { name: "stats", icon: "📈" },
  { name: "words", icon: "📚" },
  { name: "settings", icon: "⚙️" },
] as const;

/** Main navigation: a fixed bottom tab bar on phones, a vertical list in the sidebar on wide screens. */
export default defineComponent({
  name: "BarNavigation",
  setup() {
    const { t } = useI18n();
    return { t, links };
  },
});
</script>

<style scoped>
.bar-navigation {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 10;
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

@media (min-width: 900px) {
  .bar-navigation {
    position: static;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: none;
    border-top: none;
    padding: 0;
  }
  .nav-link {
    flex-direction: row;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 999px;
    font-size: 0.95rem;
  }
  .nav-link:hover {
    background: var(--color-surface-variant);
  }
  .nav-link.router-link-exact-active {
    background: color-mix(in srgb, var(--color-primary) 12%, transparent);
  }
  .nav-icon {
    font-size: 1.1rem;
  }
}
</style>
