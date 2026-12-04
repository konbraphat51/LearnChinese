// Tests for the key-to-action mapping of practice shortcuts.
import { describe, expect, it } from "vitest";
import { resolveShortcut } from "../Src/Composables/UseShortcutsTask";

describe("resolveShortcut", () => {
  it("maps digits 1–9 to zero-based option indices", () => {
    expect(resolveShortcut("1")).toEqual({ kind: "option", index: 0 });
    expect(resolveShortcut("4")).toEqual({ kind: "option", index: 3 });
    expect(resolveShortcut("0")).toBeNull();
  });

  it("maps Enter to advance and Space/R to replay", () => {
    expect(resolveShortcut("Enter")).toEqual({ kind: "advance" });
    expect(resolveShortcut(" ")).toEqual({ kind: "play" });
    expect(resolveShortcut("R")).toEqual({ kind: "play" });
  });

  it("ignores other keys", () => {
    expect(resolveShortcut("a")).toBeNull();
    expect(resolveShortcut("Escape")).toBeNull();
  });
});
