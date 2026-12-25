import { describe, expect, it } from "vitest";
import { offlineDraft, writers } from "@/lib/providers.server";
const brief = { context: "Mom's birthday in Dubai", mood: "happy", genre: "pop", vocal: "female", language: "English", lengthSec: 180, mediaSummary: "1 photo", images: [], mode: "all" as const };
describe("offline songwriter (no Lovable, no key)", () => {
  it("writes a full original draft with no API key", async () => {
    const d = await writers["direct-ai"].writeSong(brief);
    expect(d.title.length).toBeGreaterThan(0);
    expect(d.lyrics).toContain("[Chorus]");
    expect(writers["direct-ai"].isConfigured()).toBe(true);
  });
  it("writes Arabic lyrics for Arabic briefs", () => {
    const d = offlineDraft({ ...brief, language: "Arabic", context: "عيد ميلاد أمي" });
    expect(d.lyrics).toContain("[الكورس]");
  });
});
