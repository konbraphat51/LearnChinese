// Unit tests for phonological contrast classification and distances.
import { describe, expect, it } from "vitest";
import { classifyContrastSegment, measureDistanceSyllable, measureDistanceWord, tagErrorSound } from "../Src/Domain/Phonology";

describe("classifyContrastSegment", () => {
  it("detects each contrast", () => {
    expect(classifyContrastSegment("ba4", "pa4")).toBe("aspiration");
    expect(classifyContrastSegment("zhi1", "chi1")).toBe("aspiration");
    expect(classifyContrastSegment("si4", "shi4")).toBe("retroflex");
    expect(classifyContrastSegment("shan1", "shang1")).toBe("nasal");
    expect(classifyContrastSegment("yan2", "yang2")).toBe("nasal");
    expect(classifyContrastSegment("lu4", "lv4")).toBe("umlaut");
    expect(classifyContrastSegment("yu3", "wu3")).toBe("umlaut");
    expect(classifyContrastSegment("ma1", "ma3")).toBeNull();
    expect(classifyContrastSegment("ma1", "shu1")).toBe("other");
  });
});

describe("distances", () => {
  it("ranks tone neighbors closer than unrelated words", () => {
    expect(measureDistanceSyllable("mai3", "mai4")).toBeLessThan(measureDistanceSyllable("mai3", "shu1"));
    expect(measureDistanceWord(["tang1"], ["tang2"])).toBeLessThan(measureDistanceWord(["tang1"], ["dian4", "nao3"]));
  });
});

describe("tagErrorSound", () => {
  it("tags tone and segment confusions", () => {
    expect(tagErrorSound(["mai3"], ["mai4"])).toBe("tone");
    expect(tagErrorSound(["si4"], ["shi2"])).toBe("segment:retroflex");
    expect(tagErrorSound(["mao1"], ["gou3"])).toBe("lexical");
  });
});
