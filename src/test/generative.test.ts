import { describe, expect, it } from "vitest";
import {
  draftLyrics,
  hashSeed,
  makeMotif,
  masterLoudness,
  measurePeakRms,
  planSong,
  suggestTitle,
} from "@/lib/generative";

describe("generative engine helpers", () => {
  it("seeds deterministically from prompt", () => {
    expect(hashSeed("dubai sunset")).toBe(hashSeed("dubai sunset"));
    expect(hashSeed("dubai sunset")).not.toBe(hashSeed("kerala rain"));
  });
  it("drafts structured original lyrics with repeating hook", () => {
    const l = draftLyrics("my daughter first steps at home", "Joyful");
    for (const part of [
      "[Verse 1]",
      "[Pre-Chorus]",
      "[Chorus]",
      "[Bridge]",
      "[Final Chorus]",
      "[Outro]",
    ])
      expect(l).toContain(part);
    expect(l).toContain("my daughter first steps at home");
    // hook repeats at least 3 times (chorus x2 + final)
    expect(l.split("Hold this moment, let it shine").length - 1).toBeGreaterThanOrEqual(3);
  });
  it("suggests a title, skipping stop words", () => {
    expect(suggestTitle("sunset over the marina")).toBe("Sunset Marina");
    expect(suggestTitle("")).toBe("Golden Memory");
  });
});

describe("song form", () => {
  it("plans full structure scaled to length, bars sum exactly", () => {
    for (const bars of [8, 12, 18, 24, 32, 48]) {
      const plan = planSong(bars);
      expect(plan.reduce((s, x) => s + x.bars, 0)).toBe(bars);
      expect(plan[0]!.name).toBe("Intro");
      expect(plan[plan.length - 1]!.name).toBe("Outro");
      expect(plan.some((x) => x.name === "Chorus" || x.name === "Final Chorus")).toBe(true);
      // contiguous, energy peaks at chorus
      let start = 0;
      for (const s of plan) {
        expect(s.startBar).toBe(start);
        start += s.bars;
      }
      const chorus = plan.find((x) => x.name.includes("Chorus"))!;
      expect(chorus.energy).toBeGreaterThan(plan[0]!.energy);
    }
    expect(planSong(48).some((x) => x.name === "Bridge")).toBe(true);
  });
  it("preview vs full song durations scale sections (96 BPM, bar=2.5s)", () => {
    const barsFor = (sec: number) => Math.max(4, Math.floor(sec / 2.5));
    expect(barsFor(45)).toBe(18);
    expect(barsFor(180)).toBe(72);
    for (const sec of [45, 60, 120, 180]) {
      const plan = planSong(barsFor(sec));
      expect(plan.reduce((a, x) => a + x.bars, 0)).toBe(barsFor(sec));
    }
    expect(planSong(barsFor(180)).length).toBeGreaterThan(planSong(barsFor(45)).length);
    expect(planSong(barsFor(180)).some((x) => x.name === "Bridge")).toBe(true);
  });
  it("motifs are singable 2-bar phrases with rests and accents", () => {
    let a = 42;
    const rand = () => {
      a = (a * 1103515245 + 12345) % 2147483648;
      return a / 2147483648;
    };
    const m = makeMotif(rand, 0.95);
    expect(m.length).toBeGreaterThanOrEqual(5);
    for (const e of m) {
      expect(e.step).toBeGreaterThanOrEqual(0);
      expect(e.step).toBeLessThan(32);
      expect(e.degree).toBeGreaterThanOrEqual(0);
      expect(e.degree).toBeLessThanOrEqual(11);
    }
  });
});

describe("mastering loudness", () => {
  it("normalizes quiet audio up to RMS target without clipping", () => {
    const ch = new Float32Array(44100);
    for (let i = 0; i < ch.length; i++) ch[i] = 0.02 * Math.sin((2 * Math.PI * 440 * i) / 44100);
    masterLoudness([ch, new Float32Array(ch)], 0.16, -1);
    const { peak, rms } = measurePeakRms([ch]);
    expect(peak).toBeLessThanOrEqual(0.9);
    expect(rms).toBeGreaterThan(0.1);
  });
  it("tames hot audio under the ceiling", () => {
    const ch = new Float32Array(44100).fill(0.99);
    masterLoudness([ch], 0.16, -1);
    const { peak } = measurePeakRms([ch]);
    expect(peak).toBeLessThanOrEqual(Math.pow(10, -1 / 20) + 0.001);
  });
});

import { STYLES, draftArabicLyrics, hasArabic, isArabicStyle } from "@/lib/generative";
describe("Arabic first-class", () => {
  it("has Khaleeji and Arabic Pop styles", () => {
    expect(STYLES).toContain("Khaleeji");
    expect(STYLES).toContain("Arabic Pop");
    expect(isArabicStyle("Khaleeji")).toBe(true);
    expect(isArabicStyle("Pop")).toBe(false);
  });
  it("Arabic prompt gives original Arabic structured lyrics with repeating hook", () => {
    const l = draftLyrics("ذكرى جميلة في دبي مع أمي", "Nostalgic");
    expect(hasArabic(l)).toBe(true);
    expect(l).toContain("[الكورس]");
    expect(l).toContain("ذكرى جميلة في دبي مع أمي");
    expect(l.split("خلّي الذكرى تغنّي لنا").length - 1).toBeGreaterThanOrEqual(3);
    expect(draftArabicLyrics("birthday in Dubai", "Joyful")).toContain("[المقطع الأول]");
    expect(draftLyrics("birthday", "Joyful", undefined, "ar")).toContain("[الكورس]");
  });
});
