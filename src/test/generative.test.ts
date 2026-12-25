import { describe, expect, it } from "vitest";
import { draftLyrics, hashSeed, suggestTitle } from "@/lib/generative";

describe("generative engine helpers", () => {
  it("seeds deterministically from prompt", () => {
    expect(hashSeed("dubai sunset")).toBe(hashSeed("dubai sunset"));
    expect(hashSeed("dubai sunset")).not.toBe(hashSeed("kerala rain"));
  });
  it("drafts original verse/chorus lyrics from the memory", () => {
    const l = draftLyrics("my daughter first steps at home", "Joyful");
    expect(l).toContain("[Verse 1]");
    expect(l).toContain("[Chorus]");
    expect(l).toContain("my daughter first steps at home");
  });
  it("suggests a title", () => {
    expect(suggestTitle("sunset over the marina")).toBe("Sunset Over Marina");
    expect(suggestTitle("")).toBe("Golden Memory");
  });
});
