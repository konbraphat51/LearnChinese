// Application entry point: mounts the root component with router and i18n.
import { createApp } from "vue";
import App from "./App.vue";
import { i18n } from "./I18n/Index";
import { router } from "./Router";
import "./Styles/Global.css";

createApp(App).use(router).use(i18n).mount("#app");
