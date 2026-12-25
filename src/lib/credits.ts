// Referral + credits — LOCAL DEMO LEDGER until Supabase/Stripe backend is connected.
// Server schema: supabase/migrations/20261225233000_referrals_credits.sql
// Rules: inviter +20 when friend creates first song · friend +10 welcome ·
// cap 10 rewarded invites/month (200 credits) · no self-referral · one reward per friend.
export const FREE_DAILY_SONGS = 3;
export const PREVIEW_MAX_SEC = 45;
/** Length paywall: free 45s preview (3/day); longer = credits, WAV included. */
export const SONG_LENGTHS = [
  { sec: 45, label: "Preview", detail: "45 seconds · free 3/day", credits: 0, full: false },
  { sec: 60, label: "1 minute", detail: "Full song · WAV included", credits: 5, full: true },
  { sec: 120, label: "2 minutes", detail: "Full song · WAV included", credits: 10, full: true },
  {
    sec: 180,
    label: "3 minutes — Full Song",
    detail: "Complete song · WAV included",
    credits: 15,
    full: true,
  },
] as const;
export const GENERATE_COST = 5; // legacy = 1-minute song
export const PREVIEW_EXTRA_COST = 2; // preview after free daily allowance
export const DOWNLOAD_COST = 2; // preview WAV only; full songs include WAV
export const isFullSong = (sec: number) => sec > PREVIEW_MAX_SEC;
export function creditsForDuration(sec: number): number {
  if (!isFullSong(sec)) return 0;
  return SONG_LENGTHS.find((l) => l.sec >= sec)?.credits ?? 15;
}
/** Safe-profit plans: API singer cost only ever runs on credit-paid full songs. */
export const CREATOR_PLAN = { priceAed: 29, credits: 300 } as const; // ≈20 full 3-min songs
export const PRO_PLAN = { priceAed: 79, credits: 1200 } as const; // ≈80 full 3-min songs
export const GIFT_SONG_PRICE_AED = 19;
export const fullSongsForCredits = (credits: number) => Math.floor(credits / 15);
/**
 * Full Arabic Singer (paid external API) gate: only a credit-paid full song
 * (>45s) may call the API. Free daily previews — and extra previews bought
 * for 2 credits — always use the local guide engine, so free users can
 * never burn API balance.
 */
export function canUseApiSinger(durationSec: number, creditsSpent: number): boolean {
  return isFullSong(durationSec) && creditsSpent >= creditsForDuration(durationSec);
}
export const REWARDED_AD_CREDITS = 5; // watch ad = +5 credits (coming soon, no fake ads)
export const ADVERTISE_WHATSAPP = "971585538382"; // Mark Stephen, Master Dubai Realtor
export const INVITER_REWARD = 20;
export const FRIEND_WELCOME = 10;
export const MAX_REWARDED_INVITES_PER_MONTH = 10;
const KEY = "memorymelody-credits-v1";
export interface LedgerEntry {
  id: string;
  at: number;
  delta: number;
  reason: string;
}
export interface CreditsState {
  code: string;
  balance: number;
  referredBy?: string;
  welcomeClaimed?: boolean;
  firstSongQualified?: boolean;
  invitesSent: number;
  freeDay: string;
  freeUsed: number;
  history: LedgerEntry[];
}
const today = () => new Date().toISOString().slice(0, 10);
export const makeCode = (seed = Math.random()) =>
  "MM-" +
  Math.floor(seed * 36 ** 6)
    .toString(36)
    .toUpperCase()
    .padStart(6, "0");
const fresh = (): CreditsState => ({
  code: makeCode(),
  balance: 10,
  invitesSent: 0,
  freeDay: today(),
  freeUsed: 0,
  history: [{ id: "welcome", at: Date.now(), delta: 10, reason: "Welcome credits" }],
});
export function loadCredits(): CreditsState {
  try {
    const s = {
      ...fresh(),
      ...(JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {}),
    } as CreditsState;
    if (s.freeDay !== today()) {
      s.freeDay = today();
      s.freeUsed = 0;
    }
    return s;
  } catch {
    return fresh();
  }
}
export function saveCredits(s: CreditsState) {
  localStorage.setItem(KEY, JSON.stringify({ ...s, history: s.history.slice(0, 100) }));
  window.dispatchEvent(new Event("mm-credits"));
  return s;
}
const add = (s: CreditsState, delta: number, reason: string): CreditsState => ({
  ...s,
  balance: Math.max(0, s.balance + delta),
  history: [{ id: crypto.randomUUID(), at: Date.now(), delta, reason }, ...s.history],
});
/** Capture ?ref=CODE once. Friend gets +10 welcome. Self-referral ignored. */
export function captureReferral(search = window.location.search): CreditsState {
  const ref = new URLSearchParams(search).get("ref")?.trim().toUpperCase();
  let s = loadCredits();
  if (!ref || s.referredBy || s.welcomeClaimed || ref === s.code) return saveCredits(s);
  s = add(
    { ...s, referredBy: ref, welcomeClaimed: true },
    FRIEND_WELCOME,
    `Welcome bonus — invited by ${ref}`,
  );
  return saveCredits(s);
}
export function inviteLink(code: string, origin = window.location.origin) {
  return `${origin}/create?ref=${encodeURIComponent(code)}`;
}
export function recordInviteSent() {
  const s = loadCredits();
  return saveCredits({ ...s, invitesSent: s.invitesSent + 1 });
}
export interface GenerateSpend {
  state: CreditsState;
  usedFree: boolean;
  cost: number;
  durationSec: number;
}
/** Preview: free daily allowance, then 2 credits. Full song (>45s): credits by length, never free. Null = cannot afford. */
export function spendGenerate(durationSec = PREVIEW_MAX_SEC): GenerateSpend | null {
  let s = loadCredits();
  if (!isFullSong(durationSec) && s.freeUsed < FREE_DAILY_SONGS) {
    s = saveCredits({ ...s, freeUsed: s.freeUsed + 1 });
    return { state: s, usedFree: true, cost: 0, durationSec };
  }
  const cost = isFullSong(durationSec) ? creditsForDuration(durationSec) : PREVIEW_EXTRA_COST;
  if (s.balance < cost) return null;
  const mins =
    durationSec >= 60 ? `${Math.round(durationSec / 60)}-minute full song` : "Preview song";
  s = saveCredits(
    add(
      s,
      -cost,
      `${mins} (${cost} credits, WAV ${isFullSong(durationSec) ? "included" : "extra"})`,
    ),
  );
  return { state: s, usedFree: false, cost, durationSec };
}
export function refundGenerate(spend: boolean | GenerateSpend) {
  const s = loadCredits();
  if (spend === true || (typeof spend === "object" && spend.usedFree))
    return saveCredits({ ...s, freeUsed: Math.max(0, s.freeUsed - 1) });
  const cost = typeof spend === "object" ? spend.cost : GENERATE_COST;
  return saveCredits(add(s, cost, "Refund — generation failed"));
}
export function spendDownload(): CreditsState | null {
  const s = loadCredits();
  if (s.balance < DOWNLOAD_COST) return null;
  return saveCredits(add(s, -DOWNLOAD_COST, "WAV download"));
}
/** First song by an invited friend qualifies inviter's +20 (credited server-side once backend live). */
export function qualifyFirstSong(): boolean {
  const s = loadCredits();
  if (!s.referredBy || s.firstSongQualified) return false;
  saveCredits({ ...s, firstSongQualified: true });
  return true;
}
