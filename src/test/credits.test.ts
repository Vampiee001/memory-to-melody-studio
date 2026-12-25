import { describe, expect, it, beforeEach } from "vitest";
import { captureReferral, spendGenerate, spendDownload, loadCredits, inviteLink, FREE_DAILY_SONGS } from "@/lib/credits";
describe("referral credits", () => {
  beforeEach(() => localStorage.clear());
  it("friend welcome +10 once, no self-referral", () => {
    const s = captureReferral("?ref=MM-ABC123");
    expect(s.balance).toBe(20); expect(s.referredBy).toBe("MM-ABC123");
    expect(captureReferral("?ref=MM-XYZ999").balance).toBe(20);
  });
  it("free daily then credits, download spends", () => {
    for (let i = 0; i < FREE_DAILY_SONGS; i++) expect(spendGenerate()?.usedFree).toBe(true);
    expect(spendGenerate()?.usedFree).toBe(false);
    expect(loadCredits().balance).toBe(5);
    expect(spendDownload()?.balance).toBe(3);
  });
  it("invite link carries code", () => {
    expect(inviteLink("MM-ABC123", "https://example.com")).toBe("https://example.com/create?ref=MM-ABC123");
  });
});
