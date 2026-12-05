import { afterEach, describe, expect, it, vi } from "vitest";
import { writers, musicProviders, beatProviders, coverProviders, masteringProviders } from "../lib/providers.server";

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("provider spending policy", () => {
  it("does not enable billable AI merely because credentials exist", () => {
    vi.stubEnv("LOVABLE_API_KEY", "test-key");
    vi.stubEnv("ALLOW_BILLABLE_AI", "false");
    for (const provider of [...Object.values(writers), ...Object.values(musicProviders), ...Object.values(beatProviders), ...Object.values(coverProviders)]) {
      expect(provider.isConfigured()).toBe(false);
    }
  });
  it("blocks direct music calls without making a network request", async () => {
    vi.stubEnv("ALLOW_BILLABLE_AI", "false");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(musicProviders["lovable-lyria"].compose({ prompt: "test", lyrics: "test", lengthSec: 30 })).rejects.toThrow("spending policy");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("requires explicit opt-in for external mastering", () => {
    vi.stubEnv("MASTERING_API_URL", "https://example.invalid");
    vi.stubEnv("MASTERING_API_KEY", "test-key");
    vi.stubEnv("ALLOW_EXTERNAL_MASTERING", "false");
    expect(masteringProviders["mastering-api"].isConfigured()).toBe(false);
  });
});
