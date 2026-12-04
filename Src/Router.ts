// Client-side routes (hash history so the app works from any static host path, e.g. GitHub Pages).
import { createRouter, createWebHashHistory } from "vue-router";
import ViewHome from "./Views/ViewHome.vue";
import ViewPractice from "./Views/ViewPractice.vue";
import ViewSettings from "./Views/ViewSettings.vue";
import ViewStats from "./Views/ViewStats.vue";
import ViewWords from "./Views/ViewWords.vue";

/** The application router. */
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", name: "home", component: ViewHome },
    { path: "/session", name: "session", component: ViewPractice, props: { mode: "session" }, meta: { isFocus: true } },
    { path: "/diagnosis", name: "diagnosis", component: ViewPractice, props: { mode: "diagnosis" }, meta: { isFocus: true } },
    { path: "/assessment", name: "assessment", component: ViewPractice, props: { mode: "assessment" }, meta: { isFocus: true } },
    { path: "/stats", name: "stats", component: ViewStats },
    { path: "/words", name: "words", component: ViewWords },
    { path: "/settings", name: "settings", component: ViewSettings },
  ],
});
