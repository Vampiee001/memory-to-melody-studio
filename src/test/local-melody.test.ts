import { describe, expect, it } from "vitest";
import { localMelody } from "../lib/local-melody";
describe("local melody", () => {
  it("writes PCM WAV with correct data size", () => {
    const bytes = localMelody("memory", 1);
    const view = new DataView(bytes.buffer);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("RIFF");
    expect(view.getUint32(40, true)).toBe(32000);
    expect(bytes.length).toBe(32044);
  });
  it("is deterministic and non-silent", () => {
    const a = localMelody("memory", 1);
    expect(a).toEqual(localMelody("memory", 1));
    expect(a.slice(44).some(x => x !== 0)).toBe(true);
  });
  it("bounds duration", () => {
    expect(localMelody("x", 999).length).toBe(960044);
    expect(localMelody("x", -1).length).toBe(32044);
  });
});
