import { describe, expect, it } from "vitest";
import {
  extractHook,
  shareCaptionAr,
  shareCaptionEn,
  shareFileName,
  whatsappShareUrl,
  drawShareCard,
} from "@/lib/viral-share";

const song = {
  title: "For Amma",
  prompt: "song for mother",
  style: "Khaleeji",
  mood: "Nostalgic",
  recipient: "Amma",
  occasion: "For Mother",
  preview: true,
  lyrics: "[Verse]\nsoft line\n[Chorus]\nYa Ammi, your prayer lights my road\nsecond line",
  peaks: [0.2, 0.8, 0.5],
};
const url = "https://example.com/create?ref=MM-ABC123";

describe("viral share", () => {
  it("extracts chorus hook first", () => {
    expect(extractHook(song.lyrics)).toBe("Ya Ammi, your prayer lights my road");
    expect(extractHook("", "fallback")).toBe("fallback");
  });
  it("EN caption has recipient, occasion, invite ref, hashtags", () => {
    const c = shareCaptionEn(song, url);
    expect(c).toContain("for Amma");
    expect(c).toContain("For Mother");
    expect(c).toContain("ref=MM-ABC123");
    expect(c).toContain("#MemoryToMelody");
    expect(c).toContain("Free 45s previews, 3/day");
  });
  it("Arabic caption is Arabic with invite + hashtags", () => {
    const c = shareCaptionAr(song, url);
    expect(c).toMatch(/[\u0600-\u06FF]/);
    expect(c).toContain("ref=MM-ABC123");
    expect(c).toContain("#أغنية_هدية");
  });
  it("whatsapp url encodes caption", () => {
    expect(whatsappShareUrl("a b&c")).toBe("https://wa.me/?text=a%20b%26c");
  });
  it("file name is safe", () => {
    expect(shareFileName("For Amma!")).toBe("For-Amma-share.png");
  });
  it("draws 1080x1920 card without throwing (jsdom canvas stubbed if needed)", () => {
    const canvas = document.createElement("canvas");
    // jsdom has no 2d context by default; drawShareCard must still size the canvas.
    drawShareCard(canvas, song, url);
    expect(canvas.width).toBe(1080);
    expect(canvas.height).toBe(1920);
  });
});
