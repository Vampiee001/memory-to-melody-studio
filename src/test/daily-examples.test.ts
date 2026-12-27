import { describe, expect, it } from "vitest";
import { DAILY_EXAMPLES, exampleForDate, trackingRow, TRACKING_HEADER } from "@/lib/daily-examples";

describe("daily examples rotation", () => {
  it("has 14 unique days, hooks, prompts", () => {
    expect(DAILY_EXAMPLES).toHaveLength(14);
    expect(new Set(DAILY_EXAMPLES.map((e) => e.day)).size).toBe(14);
    expect(new Set(DAILY_EXAMPLES.map((e) => e.hook)).size).toBe(14);
    expect(new Set(DAILY_EXAMPLES.map((e) => e.prompt)).size).toBe(14);
  });
  it("covers Arabic Khaleeji, Malayalam, Hindi, English", () => {
    const langs = new Set(DAILY_EXAMPLES.map((e) => e.language));
    expect(langs).toEqual(new Set(["Arabic (Khaleeji)", "Malayalam", "Hindi", "English"]));
    for (const l of langs)
      expect(DAILY_EXAMPLES.filter((e) => e.language === l).length).toBeGreaterThanOrEqual(3);
  });
  it("every example has caption; Arabic ones have Arabic caption", () => {
    for (const e of DAILY_EXAMPLES) {
      expect(e.captionEn).toContain("#MemoryToMelody");
      if (e.language.startsWith("Arabic")) expect(e.captionAr).toMatch(/[\u0600-\u06FF]/);
    }
  });
  it("no repeat within 14 consecutive days, then cycle increments", () => {
    const start = new Date(Date.UTC(2026, 11, 28));
    const seen = new Set<number>();
    for (let i = 0; i < 14; i++) {
      const t = exampleForDate(new Date(start.getTime() + i * 86_400_000));
      seen.add(t.example.day);
    }
    expect(seen.size).toBe(14);
    const a = exampleForDate(start);
    const b = exampleForDate(new Date(start.getTime() + 14 * 86_400_000));
    expect(b.example.day).toBe(a.example.day);
    expect(b.cycle).toBe(a.cycle + 1);
  });
  it("tracking row matches header columns", () => {
    const t = exampleForDate(new Date(Date.UTC(2026, 11, 28)));
    const row = trackingRow(t, "TikTok", "https://example.com");
    expect(row.split("|").length).toBe(TRACKING_HEADER.split("\n")[0]!.split("|").length);
    expect(row).toContain(t.dateISO);
    expect(row).toContain(t.example.hook);
  });
});
