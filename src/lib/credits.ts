// Referral + credits — LOCAL DEMO LEDGER until Supabase/Stripe backend is connected.
// Server schema: supabase/migrations/20261225233000_referrals_credits.sql
// Rules: inviter +20 when friend creates first song · friend +10 welcome ·
// cap 10 rewarded invites/month (200 credits) · no self-referral · one reward per friend.
export const FREE_DAILY_SONGS = 3;
export const GENERATE_COST = 5;
export const DOWNLOAD_COST = 2;
export const INVITER_REWARD = 20;
export const FRIEND_WELCOME = 10;
export const MAX_REWARDED_INVITES_PER_MONTH = 10;
const KEY = "memorymelody-credits-v1";
export interface LedgerEntry { id: string; at: number; delta: number; reason: string }
export interface CreditsState {
  code: string; balance: number; referredBy?: string; welcomeClaimed?: boolean;
  firstSongQualified?: boolean; invitesSent: number; freeDay: string; freeUsed: number;
  history: LedgerEntry[];
}
const today = () => new Date().toISOString().slice(0, 10);
export const makeCode = (seed = Math.random()) =>
  "MM-" + Math.floor(seed * 36 ** 6).toString(36).toUpperCase().padStart(6, "0");
const fresh = (): CreditsState => ({
  code: makeCode(), balance: 10, invitesSent: 0, freeDay: today(), freeUsed: 0,
  history: [{ id: "welcome", at: Date.now(), delta: 10, reason: "Welcome credits" }],
});
export function loadCredits(): CreditsState {
  try {
    const s = { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {}) } as CreditsState;
    if (s.freeDay !== today()) { s.freeDay = today(); s.freeUsed = 0; }
    return s;
  } catch { return fresh(); }
}
export function saveCredits(s: CreditsState) {
  localStorage.setItem(KEY, JSON.stringify({ ...s, history: s.history.slice(0, 100) }));
  window.dispatchEvent(new Event("mm-credits"));
  return s;
}
const add = (s: CreditsState, delta: number, reason: string): CreditsState => ({
  ...s, balance: Math.max(0, s.balance + delta),
  history: [{ id: crypto.randomUUID(), at: Date.now(), delta, reason }, ...s.history],
});
/** Capture ?ref=CODE once. Friend gets +10 welcome. Self-referral ignored. */
export function captureReferral(search = window.location.search): CreditsState {
  const ref = new URLSearchParams(search).get("ref")?.trim().toUpperCase();
  let s = loadCredits();
  if (!ref || s.referredBy || s.welcomeClaimed || ref === s.code) return saveCredits(s);
  s = add({ ...s, referredBy: ref, welcomeClaimed: true }, FRIEND_WELCOME, `Welcome bonus — invited by ${ref}`);
  return saveCredits(s);
}
export function inviteLink(code: string, origin = window.location.origin) {
  return `${origin}/create?ref=${encodeURIComponent(code)}`;
}
export function recordInviteSent() {
  const s = loadCredits(); return saveCredits({ ...s, invitesSent: s.invitesSent + 1 });
}
/** Spend for a generation: free daily allowance first, then credits. Null = cannot afford. */
export function spendGenerate(): { state: CreditsState; usedFree: boolean } | null {
  let s = loadCredits();
  if (s.freeUsed < FREE_DAILY_SONGS) {
    s = saveCredits({ ...s, freeUsed: s.freeUsed + 1 });
    return { state: s, usedFree: true };
  }
  if (s.balance < GENERATE_COST) return null;
  s = saveCredits(add(s, -GENERATE_COST, "Song generation"));
  return { state: s, usedFree: false };
}
export function refundGenerate(usedFree: boolean) {
  const s = loadCredits();
  return saveCredits(usedFree
    ? { ...s, freeUsed: Math.max(0, s.freeUsed - 1) }
    : add(s, GENERATE_COST, "Refund — generation failed"));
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
