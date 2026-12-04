// Application-wide learner state: loads the event log, keeps the learner model in sync and exposes settings.
import { reactive, shallowRef, triggerRef } from "vue";
import { CatalogContent } from "../Content/CatalogContent";
import { ModelLearner } from "../Domain/ModelLearner";
import { SchedulerEdge } from "../Domain/SchedulerEdge";
import type { EventResponse } from "../Domain/Types";
import { playerSpeech } from "../Services/PlayerSpeech";
import { StoreEvent } from "../Services/StoreEvent";
import { createSettingsDefault, loadSettings, saveSettings, type Settings } from "../Services/StoreSettings";

const catalog = new CatalogContent();
const scheduler = new SchedulerEdge();
const storeEvent = new StoreEvent();
const events = shallowRef<EventResponse[]>([]);
const model = shallowRef<ModelLearner>(new ModelLearner(catalog, scheduler));
const settings = reactive<Settings>(loadSettings());
const status = reactive({ isLoaded: false, errorLoad: "" });

/** Loads events and rebuilds the model once per app start. */
async function loadLearner(): Promise<void> {
  try {
    events.value = await storeEvent.listEvents();
    model.value = ModelLearner.rebuild(events.value, catalog, scheduler);
  } catch (error) {
    status.errorLoad = String(error);
  }
  playerSpeech.setPreferences(settings.voices);
  await playerSpeech.loadVoices();
  status.isLoaded = true;
}

/** Appends an event to the log and applies it to the model incrementally. */
async function recordEvent(event: EventResponse): Promise<void> {
  let stored = event;
  try {
    stored = await storeEvent.addEvent(event);
  } catch (error) {
    status.errorLoad = String(error);
  }
  events.value.push(stored);
  model.value.applyEvent(stored);
  triggerRef(events);
  triggerRef(model);
}

/** Replaces the log (backup restore) and rebuilds the model. */
async function replaceEvents(list: EventResponse[]): Promise<void> {
  await storeEvent.replaceEvents(list);
  events.value = await storeEvent.listEvents();
  model.value = ModelLearner.rebuild(events.value, catalog, scheduler);
}

/** Deletes all learning data and resets settings (keeps the UI language). */
async function resetLearner(): Promise<void> {
  await storeEvent.clearEvents();
  const locale = settings.locale;
  Object.assign(settings, createSettingsDefault(), { locale });
  persistSettings();
  events.value = [];
  model.value = new ModelLearner(catalog, scheduler);
}

/** Saves settings and applies voice preferences. */
function persistSettings(): void {
  saveSettings({ ...settings, voices: { ...settings.voices } });
  playerSpeech.setPreferences(settings.voices);
}

/** Accessor for the shared learner state. */
export function useLearner() {
  return { catalog, events, model, settings, status, loadLearner, recordEvent, replaceEvents, resetLearner, persistSettings };
}
