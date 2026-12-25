import { useEffect, useState } from "react";
import { Coins, Copy, Gift, MessageCircle, Users, Megaphone, PlayCircle, Bitcoin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  captureReferral,
  inviteLink,
  loadCredits,
  recordInviteSent,
  FREE_DAILY_SONGS,
  DOWNLOAD_COST,
  INVITER_REWARD,
  FRIEND_WELCOME,
  MAX_REWARDED_INVITES_PER_MONTH,
  REWARDED_AD_CREDITS,
  ADVERTISE_WHATSAPP,
  type CreditsState,
} from "@/lib/credits";

export function useCredits() {
  const [s, setS] = useState<CreditsState | null>(null);
  useEffect(() => {
    const sync = () => setS(loadCredits());
    setS(captureReferral());
    window.addEventListener("mm-credits", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mm-credits", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return s;
}

export function CreditsPanel() {
  const s = useCredits();
  if (!s) return null;
  const link = inviteLink(s.code);
  const text = `🎵 Make a song from your memories with MemoryMelody — you get ${FRIEND_WELCOME} free credits with my invite: ${link}`;
  return (
    <section className="surface space-y-4 p-6" aria-label="Credits and invites">
      <p className="rounded-xl border border-warning/40 p-3 text-sm text-warning">Device-only preview demo: these are not purchased or verified account credits. Referral rewards and paid singing are not live.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Coins className="size-6 text-gold" />
        <h2 className="text-2xl font-semibold">{s.balance} demo credits</h2>
        <Badge variant="outline" className="border-gold text-gold">
          {Math.max(0, FREE_DAILY_SONGS - s.freeUsed)} free previews left today
        </Badge>
        <span className="text-sm text-muted-foreground">
          45s preview free 3/day · Full song 1 min 5 / 2 min 10 / 3 min 15 credits, WAV included ·
          preview WAV {DOWNLOAD_COST} credits
        </span>
      </div>
      <div className="rounded-2xl border border-border p-4">
        <p className="flex items-center gap-2 font-medium">
          <Users className="size-5 text-gold" /> Invite friends, earn credits
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Friend gets <strong className="text-foreground">+{FRIEND_WELCOME} welcome credits</strong>
          . When they create their first song, you earn{" "}
          <strong className="text-foreground">+{INVITER_REWARD} credits</strong>. Cap{" "}
          {MAX_REWARDED_INVITES_PER_MONTH} rewarded invites/month · no self-invites · one reward per
          friend.
        </p>
        <p className="mt-3 break-all rounded-xl bg-muted px-3 py-2 text-sm">{link}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Your code: {s.code} · invites sent: {s.invitesSent}
          {s.referredBy
            ? ` · invited by ${s.referredBy}${s.firstSongQualified ? " · first song done ✓" : ""}`
            : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="gold"
            onClick={() => {
              recordInviteSent();
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
            }}
          >
            <MessageCircle /> Invite on WhatsApp
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              recordInviteSent();
              await navigator.clipboard.writeText(link);
              toast.success("Invite link copied");
            }}
          >
            <Copy /> Copy invite link
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-border p-4">
        <PlayCircle className="size-5 text-gold" />
        <p className="text-sm">
          <strong>Watch an ad, earn +{REWARDED_AD_CREDITS} credits</strong>{" "}
          <span className="text-muted-foreground">— coming soon. No ads are shown yet.</span>
        </p>
        <Button variant="outline" disabled aria-disabled="true">
          Watch ad · coming soon
        </Button>
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-gold">Credits history</summary>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {s.history.slice(0, 12).map((h) => (
            <li key={h.id} className="flex justify-between gap-3">
              <span>
                {h.reason} · {new Date(h.at).toLocaleDateString()}
              </span>
              <span className={h.delta >= 0 ? "text-gold" : ""}>
                {h.delta >= 0 ? "+" : ""}
                {h.delta}
              </span>
            </li>
          ))}
        </ul>
      </details>
      <p className="text-xs text-muted-foreground">
        Demo ledger on this device until accounts + Stripe backend go live — balances and inviter
        rewards will then move to your account automatically. No payment is taken yet.
      </p>
    </section>
  );
}

const PLANS = [
  {
    name: "Free",
    price: "AED 0",
    points: [
      `${FREE_DAILY_SONGS} previews/day (45 seconds)`,
      "Listen + share",
      "Guide vocal (local engine)",
      "Earn credits by inviting",
    ],
  },
  {
    name: "Creator",
    price: "AED 29/mo",
    points: [
      "300 credits/month",
      "Full songs 1–3 min, WAV included",
      "≈20 full 3-min songs/month",
      "Full Arabic Singer on credit songs",
      "Commercial use",
    ],
    hot: true,
  },
  {
    name: "Pro",
    price: "AED 79/mo",
    points: [
      "1,200 credits/month",
      "Full songs 1–3 min, WAV included",
      "≈80 full 3-min songs/month",
      "Full Arabic Singer on credit songs",
      "Priority generation",
      "Spotify release package",
    ],
  },
  {
    name: "Gift Song",
    price: "AED 19 once",
    points: [
      "One full 3-minute song",
      "WAV download included",
      "Birthday / wedding, no subscription",
    ],
  },
];
export function PricingSection() {
  return (
    <section className="space-y-4" aria-label="Pricing">
      <h2 className="flex items-center gap-2 text-2xl font-semibold">
        <Gift className="text-gold" /> Pricing
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => (
          <div key={p.name} className={`surface p-5 ${p.hot ? "border-gold" : ""}`}>
            {p.hot && (
              <Badge variant="outline" className="mb-2 border-gold text-gold">
                Most popular
              </Badge>
            )}
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="text-2xl font-semibold text-gold">{p.price}</p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {p.points.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Full songs cost credits by length: 1 min 5 · 2 min 10 · 3 min 15, WAV included. Free previews use the guide vocal only — the Full Arabic Singer API runs only on credit-paid full songs. Paid plans
        via Stripe (card, Apple Pay, Google Pay) — coming soon, no payment taken yet. Crypto (USDT / USDC / BTC) also coming soon on the website via a licensed payment gateway — web only; in a Google Play app, digital goods must use Play Billing. Invite friends
        now and earn credits free.
      </p>
    </section>
  );
}

export function MonetizationSection() {
  const wa = `https://wa.me/${ADVERTISE_WHATSAPP}?text=${encodeURIComponent(
    "Hi Mark, I want to advertise with MemoryMelody (sponsored song challenge / banner / brand gift songs).",
  )}`;
  const offers = [
    {
      title: "Sponsored song challenge",
      text: "Your brand theme, our creators make songs, best entries win credits — shared on TikTok, Reels and WhatsApp.",
    },
    {
      title: "Banner on free previews",
      text: "Reach every free listener: a tasteful sponsor banner on the 45-second preview experience. Coming soon.",
    },
    {
      title: "Brand gift songs",
      text: "Personalised Arabic / English gift songs for your customers, staff or event guests — delivered with your brand message.",
    },
  ];
  return (
    <section className="space-y-4" aria-label="Advertise with us">
      <h2 className="flex items-center gap-2 text-2xl font-semibold">
        <Megaphone className="text-gold" /> Advertise With Us
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {offers.map((o) => (
          <div key={o.title} className="surface p-5">
            <h3 className="font-semibold">{o.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{o.text}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="gold" onClick={() => window.open(wa, "_blank")}>
          <MessageCircle /> Advertise on WhatsApp
        </Button>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Bitcoin className="size-4 text-gold" /> Paying by crypto (USDT / USDC / BTC) — coming
          soon on the website via a licensed gateway. Google Play app purchases will use Play
          Billing for digital goods.
        </p>
      </div>
    </section>
  );
}
