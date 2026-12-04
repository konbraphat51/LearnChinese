// Keyboard shortcuts for practice tasks on devices with a physical keyboard.
import { onBeforeUnmount, onMounted, type Ref } from "vue";

/** What a pressed key asks the current task to do. */
export type ActionShortcut = { kind: "option"; index: number } | { kind: "advance" } | { kind: "play" };

/** Maps a KeyboardEvent.key to a task action: 1–9 choose an option, Enter continues, Space or R replays. */
export function resolveShortcut(key: string): ActionShortcut | null {
  if (/^[1-9]$/.test(key)) return { kind: "option", index: Number(key) - 1 };
  if (key === "Enter") return { kind: "advance" };
  if (key === " " || key === "r" || key === "R") return { kind: "play" };
  return null;
}

/** Returns true when the event target already handles the key itself (text fields, selects, focused buttons). */
function isHandledNatively(target: EventTarget | null, key: string): boolean {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return !target.disabled && !target.readOnly;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement) return key === "Enter" || key === " ";
  return target instanceof HTMLElement && target.isContentEditable;
}

/** Finds the enabled control inside root that the action should click. */
function findControl(root: HTMLElement, action: ActionShortcut): HTMLElement | null {
  if (action.kind === "option") {
    const option = root.querySelectorAll<HTMLButtonElement>(".option")[action.index];
    return option && !option.disabled ? option : null;
  }
  if (action.kind === "advance") {
    const buttons = root.querySelectorAll<HTMLButtonElement>(".button-primary:not(:disabled)");
    return buttons[buttons.length - 1] ?? null;
  }
  return root.querySelector<HTMLElement>(".button-play");
}

/** Clicks the matching control inside root when a shortcut key is pressed, while the component is mounted. */
export function useShortcutsTask(root: Ref<HTMLElement | null>): void {
  const handleKey = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || !root.value) return;
    if (isHandledNatively(event.target, event.key)) return;
    const action = resolveShortcut(event.key);
    const control = action ? findControl(root.value, action) : null;
    if (!control) return;
    event.preventDefault();
    control.click();
  };
  onMounted(() => window.addEventListener("keydown", handleKey));
  onBeforeUnmount(() => window.removeEventListener("keydown", handleKey));
}
