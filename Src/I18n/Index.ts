// vue-i18n setup: English default with Japanese localization.
import { createI18n } from "vue-i18n";
import { messagesEn } from "./MessagesEn";
import { messagesJa } from "./MessagesJa";

/** The i18n plugin instance. */
export const i18n = createI18n({
  legacy: false,
  locale: "en",
  fallbackLocale: "en",
  messages: { en: messagesEn, ja: messagesJa },
});
