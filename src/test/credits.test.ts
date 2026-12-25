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

import {
  CREATOR_PLAN,
  PRO_PLAN,
  GIFT_SONG_PRICE_AED,
  fullSongsForCredits,
  canUseApiSinger,
  MAX_REWARDED_INVITES_PER_MONTH,
  INVITER_REWARD,
} from "@/lib/credits";
describe("safe-profit pricing", () => {
  it("Creator 300 / Pro 1200 credits, Gift AED19", () => {
    expect(CREATOR_PLAN).toEqual({ priceAed: 29, credits: 300 });
    expect(PRO_PLAN).toEqual({ priceAed: 79, credits: 1200 });
    expect(fullSongsForCredits(CREATOR_PLAN.credits)).toBe(20);
    expect(fullSongsForCredits(PRO_PLAN.credits)).toBe(80);
    expect(GIFT_SONG_PRICE_AED).toBe(19);
  });
  it("API singer only on credit-paid full songs, never free previews", () => {
    expect(canUseApiSinger(45, 0)).toBe(false); // free daily preview
    expect(canUseApiSinger(45, 2)).toBe(false); // extra preview credits
    expect(canUseApiSinger(60, 0)).toBe(false);
    expect(canUseApiSinger(60, 5)).toBe(true);
    expect(canUseApiSinger(180, 15)).toBe(true);
  });
  it("invite rewards stay capped", () => {
    expect(MAX_REWARDED_INVITES_PER_MONTH * INVITER_REWARD).toBe(200);
  });
});
import { REWARDED_AD_CREDITS, ADVERTISE_WHATSAPP } from "@/lib/credits";
describe("monetization placeholders", () => {
  it("rewarded ad is +5 credits, advertise contact is Mark's WhatsApp", () => {
    expect(REWARDED_AD_CREDITS).toBe(5);
    expect(ADVERTISE_WHATSAPP).toBe("971585538382");
  });
});
