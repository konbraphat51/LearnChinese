// Unit tests for pinyin parsing, tone marks, sandhi and scoring.
import { describe, expect, it } from "vitest";
import { applySandhi, convertSyllableToMarks, formatPinyin, parseInputPinyin, parseSyllable, scorePinyin } from "../Src/Domain/Pinyin";

describe("parseSyllable", () => {
  it("splits initial, final and tone", () => {
    expect(parseSyllable("zhong1")).toEqual({ initial: "zh", final: "ong", tone: 1, base: "zhong" });
    expect(parseSyllable("ai4")).toEqual({ initial: "", final: "ai", tone: 4, base: "ai" });
    expect(parseSyllable("ma5").tone).toBe(5);
  });
});

describe("convertSyllableToMarks", () => {
  it("places tone marks by standard rules", () => {
    expect(convertSyllableToMarks("xue2")).toBe("xué");
    expect(convertSyllableToMarks("lv4")).toBe("lǜ");
    expect(convertSyllableToMarks("gou3")).toBe("gǒu");
    expect(convertSyllableToMarks("liu2")).toBe("liú");
    expect(convertSyllableToMarks("gui4")).toBe("guì");
    expect(formatPinyin(["ma1", "ma5"])).toBe("māma");
  });
});

describe("applySandhi", () => {
  it("changes 3-3 to 2-3", () => {
    expect(applySandhi(["shui3", "guo3"])).toEqual(["shui2", "guo3"]);
  });
  it("handles 一 and 不", () => {
    expect(applySandhi(["yi1", "ben3"], "一本")).toEqual(["yi4", "ben3"]);
    expect(applySandhi(["yi1", "ge4"], "一个")).toEqual(["yi2", "ge4"]);
    expect(applySandhi(["bu4", "shi4"], "不是")).toEqual(["bu2", "shi4"]);
  });
});

describe("parseInputPinyin", () => {
  it("parses tone numbers", () => {
    expect(parseInputPinyin("xue2xi2")).toEqual(["xue2", "xi2"]);
    expect(parseInputPinyin("Xue2 xi2")).toEqual(["xue2", "xi2"]);
    expect(parseInputPinyin("ma1ma")).toEqual(["ma1", "ma5"]);
    expect(parseInputPinyin("lu:4")).toEqual(["lv4"]);
  });
  it("parses tone marks and segments syllables", () => {
    expect(parseInputPinyin("xuéxí")).toEqual(["xue2", "xi2"]);
    expect(parseInputPinyin("zhōngguó")).toEqual(["zhong1", "guo2"]);
    expect(parseInputPinyin("lǜ")).toEqual(["lv4"]);
  });
  it("gives untoned syllables tone 5", () => {
    expect(parseInputPinyin("xuexi2")).toEqual(["xue5", "xi2"]);
  });
});

describe("scorePinyin", () => {
  it("accepts dictionary and sandhi forms", () => {
    expect(scorePinyin(["shui3", "guo3"], "shui3guo3").isCorrect).toBe(true);
    expect(scorePinyin(["shui3", "guo3"], "shui2guo3").isCorrect).toBe(true);
  });
  it("separates segment and tone errors", () => {
    const score = scorePinyin(["xue2", "xi2"], "xue3xi2");
    expect(score.isCorrect).toBe(false);
    expect(score.syllables[0]?.isSegmentCorrect).toBe(true);
    expect(score.syllables[0]?.isToneCorrect).toBe(false);
    expect(score.syllables[0]?.toneGiven).toBe(3);
  });
  it("treats ju and jv as the same", () => {
    expect(scorePinyin(["ju2"], "jv2").isCorrect).toBe(true);
  });
  it("flags wrong syllable count", () => {
    expect(scorePinyin(["xue2", "xi2"], "xue2").isFormatValid).toBe(false);
  });
});
