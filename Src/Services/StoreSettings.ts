// Loads and saves per-device settings in localStorage (fails soft when storage is unavailable).
import { settingsSessionDefault } from "../Domain/BuilderSession";
import { createId } from "../Domain/Random";
import type { SlotSpeaker } from "../Domain/ItemTask";

/** User settings stored on this device. */
export interface Settings {
  learnerId: string;
  locale: "en" | "ja";
  condition: string;
  newPerDay: number;
  reviewsMax: number;
  /** Preferred voice URI per voice slot ("" = automatic). */
  voices: Record<SlotSpeaker, string>;
}

const keyStorage = "learnchinese.settings";

/** Guesses the UI locale from the browser; English is the default. */
function detectLocale(): "en" | "ja" {
  return typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
}

/** Returns default settings with a fresh anonymous learner id. */
export function createSettingsDefault(): Settings {
  return {
    learnerId: `anon-${createId()}`,
    locale: detectLocale(),
    condition: "",
    newPerDay: settingsSessionDefault.newPerDay,
    reviewsMax: settingsSessionDefault.reviewsMax,
    voices: { trained: "", alternate: "", heldout: "" },
  };
}

/** Loads settings, merging stored values over defaults. */
export function loadSettings(): Settings {
  const defaults = createSettingsDefault();
  try {
    const raw = localStorage.getItem(keyStorage);
    if (!raw) {
      saveSettings(defaults);
      return defaults;
    }
    const stored = JSON.parse(raw) as Partial<Settings>;
    return { ...defaults, ...stored, voices: { ...defaults.voices, ...(stored.voices ?? {}) } };
  } catch {
    return defaults;
  }
}

/** Saves settings; ignores storage errors (private mode). */
export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(keyStorage, JSON.stringify(settings));
  } catch {
    // Storage unavailable: settings stay in memory for this visit.
  }
}
