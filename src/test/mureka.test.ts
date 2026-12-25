import { describe, expect, it, vi } from "vitest";
import {
  buildMurekaRequest,
  normalizeLyricsForMureka,
  parseMurekaTask,
  generateMurekaSong,
} from "@/lib/mureka";
describe("Mureka Arabic singer adapter", () => {
  it("builds Khaleeji request with Arabic lyrics and gender", () => {
    const r = buildMurekaRequest({
      lyrics: "[الكورس]\nخلّي الذكرى تغنّي لنا",
      style: "Khaleeji",
      mood: "Nostalgic",
      gender: "female",
      durationSec: 180,
    });
    expect(r.lyrics).toContain("[Chorus]");
    expect(r.lyrics).toContain("خلّي الذكرى");
    expect(r.prompt).toContain("Khaleeji");
    expect(r.prompt).toContain("180 seconds");
    expect(r.gender).toBe("female");
    expect(normalizeLyricsForMureka("[المقطع الأول]\nx")).toContain("[Verse]");
  });
  it("parses task songs", () => {
    const t = parseMurekaTask({
      id: "t1",
      status: "succeeded",
      songs: [{ url: "https://x/s.mp3", duration: 181000 }],
    });
    expect(t.songs[0]!.url).toBe("https://x/s.mp3");
  });
  it("submits and polls to success with mock fetch", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: "t1", status: "preparing", songs: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: "t1", status: "succeeded", songs: [{ url: "https://x/s.mp3" }] }),
      });
    const song = await generateMurekaSong(
      fetchFn as never,
      "test-key",
      { lyrics: "x", style: "Arabic Pop", mood: "Joyful", gender: "male", durationSec: 120 },
      { sleep: async () => {} },
    );
    expect(song.url).toBe("https://x/s.mp3");
    expect(fetchFn.mock.calls[0]![1].headers.Authorization).toBe("Bearer test-key");
  });
  it("fails clearly without key / on provider error", async () => {
    await expect(
      generateMurekaSong(vi.fn() as never, "", {
        lyrics: "x",
        style: "Khaleeji",
        mood: "Calm",
        gender: "male",
        durationSec: 60,
      }),
    ).rejects.toThrow(/not configured/);
    const bad = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    await expect(
      generateMurekaSong(bad as never, "k", {
        lyrics: "x",
        style: "Khaleeji",
        mood: "Calm",
        gender: "male",
        durationSec: 60,
      }),
    ).rejects.toThrow(/401/);
  });
});
