import { describe, expect, it } from "vitest";
import songs from "../lib/songs.functions.ts?raw";
import audio from "../components/studio/AudioStep.tsx?raw";

describe("media repair source guards", () => {
  it("checks downloaded photo size", () => {
    expect(songs).toContain("blob.size <= 4_000_000");
  });
  it("does not forward video filenames", () => {
    expect(songs).not.toContain("vids.map((v) => v.file_name)");
  });
  it("exposes audio link recovery", () => {
    expect(audio).toContain("Refresh audio link");
    expect(audio).toContain("onError={() => setPlaybackError(true)}");
  });
});
