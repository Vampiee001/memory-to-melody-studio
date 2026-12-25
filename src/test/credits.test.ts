import { describe, expect, it, beforeEach } from "vitest";
import {
  captureReferral,
  spendGenerate,
  spendDownload,
  loadCredits,
  inviteLink,
  FREE_DAILY_SONGS,
} from "@/lib/credits";
describe("referral credits", () => {
  beforeEach(() => localStorage.clear());
  it("friend welcome +10 once, no self-referral", () => {
    const s = captureReferral("?ref=MM-ABC123");
    expect(s.balance).toBe(20);
    expect(s.referredBy).toBe("MM-ABC123");
    expect(captureReferral("?ref=MM-XYZ999").balance).toBe(20);
  });
  it("free previews daily, then 2 credits, preview WAV spends", () => {
    for (let i = 0; i < FREE_DAILY_SONGS; i++) expect(spendGenerate(45)?.usedFree).toBe(true);
    const extra = spendGenerate(45);
    expect(extra?.usedFree).toBe(false);
    expect(extra?.cost).toBe(2);
    expect(loadCredits().balance).toBe(8);
    expect(spendDownload()?.balance).toBe(6);
  });
  it("invite link carries code", () => {
    expect(inviteLink("MM-ABC123", "https://example.com")).toBe(
      "https://example.com/create?ref=MM-ABC123",
    );
  });
});

import { creditsForDuration, isFullSong, refundGenerate } from "@/lib/credits";
describe("length paywall", () => {
  beforeEach(() => localStorage.clear());
  it("cost scales with length, preview free", () => {
    expect(creditsForDuration(45)).toBe(0);
    expect(creditsForDuration(60)).toBe(5);
    expect(creditsForDuration(120)).toBe(10);
    expect(creditsForDuration(180)).toBe(15);
    expect(isFullSong(45)).toBe(false);
    expect(isFullSong(180)).toBe(true);
  });
  it("full song never uses free allowance and gates on balance", () => {
    const s = spendGenerate(60); // welcome balance 10
    expect(s?.usedFree).toBe(false);
    expect(s?.cost).toBe(5);
    expect(loadCredits().balance).toBe(5);
    expect(loadCredits().freeUsed).toBe(0);
    expect(spendGenerate(180)).toBeNull(); // 15 > 5
    expect(spendGenerate(45)?.usedFree).toBe(true); // preview still free
  });
  it("refund returns exact length cost", () => {
    const s = spendGenerate(60)!;
    refundGenerate(s);
    expect(loadCredits().balance).toBe(10);
  });
});
