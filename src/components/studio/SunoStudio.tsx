import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Download,
  RefreshCw,
  Sparkles,
  Music2,
  Share2,
  Trash2,
  Disc3,
  ThumbsUp,
  ThumbsDown,
  CopyPlus,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  STYLES,
  MOODS,
  QUALITIES,
  renderTrack,
  draftLyrics,
  suggestTitle,
  isArabicStyle,
  hasArabic,
  type Style,
  type Mood,
  type Quality,
  type TrackSpec,
} from "@/lib/generative";
import {
  spendGenerate,
  refundGenerate,
  spendDownload,
  qualifyFirstSong,
  SONG_LENGTHS,
  creditsForDuration,
  isFullSong,
  FREE_DAILY_SONGS,
  DOWNLOAD_COST,
  canUseApiSinger,
} from "@/lib/credits";
import { useCredits } from "@/components/CreditsPanel";
import { Link } from "@tanstack/react-router";
import { getArabicSingerStatus, generateArabicSong } from "@/lib/songs.functions";
import { ViralSharePanel } from "@/components/studio/ViralSharePanel";
import { DailyExampleSection } from "@/components/DailyExample";
import { OCCASIONS } from "@/lib/viral-share";

interface Creation extends TrackSpec {
  id: string;
  createdAt: number;
  peaks: number[];
  rating?: 1 | -1;
  sections?: string[];
  preview?: boolean;
  externalUrl?: string;
  singer?: string;
  recipient?: string | undefined;
  occasion?: string;
}
const KEY = "memorymelody-creations-v1";
const load = (): Creation[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

export function SunoStudio() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<Style>("Pop");
  const [mood, setMood] = useState<Mood>("Nostalgic");
  const [tempo, setTempo] = useState(96);
  const [duration, setDuration] = useState(45);
  const credits = useCredits();
  const cost = creditsForDuration(duration);
  const freeLeft = credits ? Math.max(0, FREE_DAILY_SONGS - credits.freeUsed) : FREE_DAILY_SONGS;
  const canAfford = !isFullSong(duration)
    ? freeLeft > 0 || (credits?.balance ?? 0) >= 2
    : (credits?.balance ?? 0) >= cost;
  const [intensity, setIntensity] = useState(60);
  const [instrumental, setInstrumental] = useState(false);
  const [language, setLanguage] = useState<"en" | "ar">("en");
  const [singer, setSinger] = useState<"guide" | "api">("guide");
  const [vocalGender, setVocalGender] = useState<"male" | "female">("male");
  const [singerConfigured, setSingerConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    getArabicSingerStatus()
      .then((r) => setSingerConfigured(r.configured))
      .catch(() => setSingerConfigured(false));
  }, []);
  const [customLyrics, setCustomLyrics] = useState(false);
  const [lyrics, setLyrics] = useState("");
  const [title, setTitle] = useState("");
  const [recipient, setRecipient] = useState("");
  const [occasion, setOccasion] = useState<string>("Birthday");
  const [quality, setQuality] = useState<Quality>("Studio");
  const [busy, setBusy] = useState(0); // 0 idle, else progress 0..1
  const [library, setLibrary] = useState<Creation[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urls = useRef<Map<string, string>>(new Map());
  const libraryRef = useRef<Creation[]>([]);

  useEffect(() => {
    const initial = load();
    libraryRef.current = initial;
    setLibrary(initial);
  }, []);
  const save = (list: Creation[]) => {
    libraryRef.current = list;
    setLibrary(list);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
  };

  async function generate(variationOf?: Creation, steerSeed?: number) {
    const base: TrackSpec = variationOf
      ? {
          ...variationOf,
          seed: steerSeed ?? Math.floor(Math.random() * 1e9),
          title: variationOf.title.replace(/ \(variation\)$/, "") + " (variation)",
        }
      : {
          title: title.trim() || suggestTitle(prompt),
          prompt: prompt.trim() || "a golden memory",
          style,
          mood,
          tempo,
          durationSec: duration,
          intensity: intensity / 100,
          instrumental,
          lyrics: instrumental
            ? ""
            : customLyrics && lyrics.trim()
              ? lyrics
              : draftLyrics(prompt, mood, undefined, language),
          seed: Math.floor(Math.random() * 1e9),
          quality,
          language,
        };
    const spend = spendGenerate(base.durationSec);
    if (!spend) {
      toast.error(
        isFullSong(base.durationSec)
          ? `Full song needs ${creditsForDuration(base.durationSec)} credits — invite friends to earn, or see pricing.`
          : "Out of free previews today — need 2 credits. Invite friends to earn more.",
      );
      return;
    }
    setBusy(0.05);
    try {
      if (singer === "api" && !base.instrumental && !variationOf && !canUseApiSinger(base.durationSec, spend.cost)) {
        toast.error(
          "Full Arabic Singer is for credit-paid full songs (1–3 min) — free previews use the guide vocal.",
        );
      } else if (singer === "api" && !base.instrumental && !variationOf) {
        if (!singerConfigured) {
          toast.error(
            "Full Arabic Singer setup needed (server API key) — using guide vocal instead.",
          );
        } else {
          try {
            const res = await generateArabicSong({
              data: {
                lyrics: base.lyrics || draftLyrics(base.prompt, base.mood, base.title, "ar"),
                style: base.style,
                mood: base.mood,
                gender: vocalGender,
                durationSec: base.durationSec,
                title: base.title,
              },
            });
            if (res.ok) {
              const c: Creation = {
                ...base,
                id: crypto.randomUUID(),
                createdAt: Date.now(),
                peaks: Array.from(
                  { length: 48 },
                  (_, i) => 0.35 + 0.5 * Math.abs(Math.sin(i * 1.7)),
                ),
                preview: !isFullSong(base.durationSec),
                recipient: recipient.trim() || undefined,
                occasion,
                externalUrl: res.url,
                singer: `Full Arabic Singer (${vocalGender})`,
              };
              save([c, ...libraryRef.current]);
              if (qualifyFirstSong())
                toast.success("First song done — your inviter earns +20 credits 🎁");
              toast.success("Full Arabic Singer track ready — press play 🎵");
              void play(c);
              return;
            }
            toast.error(`${res.error} Using guide vocal instead.`);
          } catch {
            toast.error("Full Arabic Singer needs sign-in / failed — using guide vocal instead.");
          }
        }
      }
      const r = await renderTrack(base, setBusy);
      const c: Creation = {
        ...base,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        peaks: r.peaks,
        sections: r.sections.map((x) => x.name),
        preview: !isFullSong(base.durationSec),
        recipient: recipient.trim() || undefined,
        occasion,
      };
      urls.current.set(c.id, URL.createObjectURL(r.blob));
      save([c, ...libraryRef.current]);
      if (qualifyFirstSong()) toast.success("First song done — your inviter earns +20 credits 🎁");
      toast.success("Your track is ready — press play 🎵");
      void play(c);
    } catch {
      refundGenerate(spend);
      toast.error("Generation failed in this browser — credits refunded, try a shorter length.");
    } finally {
      setBusy(0);
    }
  }

  async function generateAB() {
    await generate();
    await generate();
    toast.success("A/B variations ready — thumbs-up the one you love 👍");
  }
  function rate(c: Creation, rating: 1 | -1) {
    save(libraryRef.current.map((x) => (x.id === c.id ? { ...x, rating } : x)));
  }

  async function blobUrl(c: Creation): Promise<string> {
    if (c.externalUrl) return c.externalUrl;
    const hit = urls.current.get(c.id);
    if (hit) return hit;
    const r = await renderTrack(c);
    const u = URL.createObjectURL(r.blob);
    urls.current.set(c.id, u);
    return u;
  }
  async function play(c: Creation) {
    const a = audioRef.current;
    if (!a) return;
    if (playingId === c.id && !a.paused) {
      a.pause();
      setPlayingId(null);
      return;
    }
    a.src = await blobUrl(c);
    await a.play();
    setPlayingId(c.id);
  }
  async function download(c: Creation) {
    // Full songs include WAV — no double charge. Preview WAV = 2 credits.
    if (!isFullSong(c.durationSec) && !spendDownload()) {
      toast.error(
        `Need ${DOWNLOAD_COST} credits for preview WAV — invite friends to earn. Full songs include WAV.`,
      );
      return;
    }
    const a = document.createElement("a");
    a.href = await blobUrl(c);
    a.download = `${c.title.replace(/[^\w ]/g, "")}.wav`;
    a.click();
  }
  async function share(c: Creation) {
    const text = `🎵 ${c.title}\n${c.style} · ${c.mood} · ${c.tempo} BPM\nMemory: ${c.prompt}\n${c.lyrics ? "\n" + c.lyrics : ""}\n— made with MemoryMelody`;
    if (navigator.share) {
      try {
        await navigator.share({ title: c.title, text });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(text);
    toast.success("Lyrics + prompt copied — paste anywhere to share");
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm transition ${active ? "border-gold bg-gold/15 text-gold" : "border-border text-muted-foreground hover:border-gold/50"}`;

  return (
    <div className="space-y-6">
      <DailyExampleSection
        onUsePrompt={(ex) => {
          setPrompt(ex.prompt);
          setRecipient(ex.recipient);
          setOccasion(ex.occasion);
          if ((STYLES as readonly string[]).includes(ex.style)) setStyle(ex.style as Style);
          if ((MOODS as readonly string[]).includes(ex.mood)) setMood(ex.mood as Mood);
          setLanguage(ex.language.startsWith("Arabic") ? "ar" : "en");
          toast.success("Today's example loaded — hit Generate, then share the card");
        }}
      />
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} className="hidden" />
      <section className="surface space-y-5 p-6" aria-label="Create">
        <div className="flex items-center gap-2">
          <Disc3 className="size-6 text-gold" />
          <h2 className="text-2xl font-semibold">Create</h2>
          <Badge variant="outline" className="border-gold text-gold">
            Instant preview engine
          </Badge>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="prompt">
            Describe your memory / song
          </label>
          <Textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            dir={hasArabic(prompt) ? "rtl" : undefined}
            placeholder="e.g. My daughter's first steps in Dubai… / ذكرى جميلة في دبي…"
          />
        </div>

        <div
          className="flex rounded-full border border-border p-1"
          role="tablist"
          aria-label="Mode"
        >
          {(
            [
              ["Song with lyrics", false],
              ["Instrumental", true],
            ] as const
          ).map(([label, val]) => (
            <button
              key={label}
              role="tab"
              aria-selected={instrumental === val}
              onClick={() => setInstrumental(val)}
              className={`flex-1 rounded-full py-2 text-sm font-medium ${instrumental === val ? "bg-gold/20 text-gold" : "text-muted-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Style</p>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((s) => (
              <button
                key={s}
                className={chip(style === s)}
                onClick={() => {
                  setStyle(s);
                  if (isArabicStyle(s)) setLanguage("ar");
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Mood</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button key={m} className={chip(mood === m)} onClick={() => setMood(m)}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Lyrics language</p>
          <div className="flex gap-2">
            {(
              [
                ["English", "en"],
                ["العربية Arabic", "ar"],
              ] as const
            ).map(([label, val]) => (
              <button key={val} className={chip(language === val)} onClick={() => setLanguage(val)}>
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Arabic styles use maqam scales, oud-like pluck and darbuka rhythm. Write your memory in
            Arabic for Arabic lyrics. Honest note: our in-browser artist sings a guide vocal melody
            (with Arabic melisma-style ornaments) — not a real human Arabic singer yet. A real
            Arabic singing voice needs an external vocal API provider, coming later.
          </p>
        </div>

        {!instrumental && (
          <div>
            <p className="mb-2 text-sm font-medium">Singer</p>
            <div className="flex flex-wrap gap-2">
              <button className={chip(singer === "guide")} onClick={() => setSinger("guide")}>
                Guide vocal · free previews
              </button>
              <button
                className={chip(singer === "api")}
                onClick={() => setSinger("api")}
                aria-disabled={!isFullSong(duration)}
              >
                {!isFullSong(duration) && <Lock className="mr-1 inline size-3.5" />}
                Full Arabic Singer · credit songs only
              </button>
              {singer === "api" &&
                (["male", "female"] as const).map((g) => (
                  <button key={g} className={chip(vocalGender === g)} onClick={() => setVocalGender(g)}>
                    {g === "male" ? "Male" : "Female"}
                  </button>
                ))}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Free 45-second previews (3/day) always use the local guide engine. The Full Arabic
              Singer API only runs on a credit-paid full song (1 min 5 · 2 min 10 · 3 min 15
              credits), so free use never burns API cost.
              {singerConfigured === false
                ? " Singer API setup still needed on the server — guide vocal is used until then."
                : ""}
            </p>
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Song length</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Song length">
            {SONG_LENGTHS.map((l) => {
              const locked = l.full && (credits?.balance ?? 0) < l.credits;
              return (
                <button
                  key={l.sec}
                  role="radio"
                  aria-checked={duration === l.sec}
                  onClick={() => setDuration(l.sec)}
                  className={`rounded-2xl border p-3 text-left transition ${duration === l.sec ? "border-gold bg-gold/15" : "border-border hover:border-gold/50"}`}
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    {locked && <Lock className="size-4 text-gold" />}
                    {l.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{l.detail}</span>
                  <span className="mt-1 block text-sm text-gold">
                    {l.full ? `${l.credits} credits` : `Free · ${freeLeft} left today`}
                  </span>
                </button>
              );
            })}
          </div>
          {!canAfford && (
            <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-sm">
              Not enough credits ({credits?.balance ?? 0}).{" "}
              <Link to="/pricing" className="text-gold underline">
                Invite friends to earn free credits, or see plans
              </Link>{" "}
              — paid checkout coming soon.
            </p>
          )}
        </div>

        {(
          [
            ["Tempo", tempo, setTempo, 60, 160, `${tempo} BPM`],
            [
              "Intensity (background-music energy)",
              intensity,
              setIntensity,
              0,
              100,
              `${intensity}%`,
            ],
          ] as const
        ).map(([label, val, set, min, max, show]) => (
          <div key={label}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium">{label}</span>
              <span className="text-gold">{show}</span>
            </div>
            <Slider
              value={[val]}
              min={min}
              max={max}
              step={1}
              onValueChange={([v]) => set(v!)}
              aria-label={label}
            />
          </div>
        ))}

        {!instrumental && (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={customLyrics}
                onChange={(e) => {
                  setCustomLyrics(e.target.checked);
                  if (e.target.checked && !lyrics)
                    setLyrics(draftLyrics(prompt, mood, undefined, language));
                }}
              />
              Custom lyrics (verse / chorus)
            </label>
            {customLyrics && (
              <Textarea
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                rows={8}
                aria-label="Custom lyrics"
                dir={language === "ar" || hasArabic(lyrics) ? "rtl" : undefined}
              />
            )}
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="For whom? e.g. Amma, my wife, Ahmed"
            aria-label="Recipient"
          />
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            aria-label="Occasion"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`Title (auto: ${suggestTitle(prompt)})`}
          aria-label="Title"
        />

        <Button
          variant="hero"
          size="lg"
          className="w-full"
          disabled={busy > 0}
          onClick={() => void generate()}
        >
          <Sparkles />{" "}
          {busy > 0
            ? `Composing… ${Math.round(busy * 100)}%`
            : isFullSong(duration)
              ? `Generate full song · ${cost} credits`
              : freeLeft > 0
                ? "Generate free preview"
                : "Generate preview · 2 credits"}
        </Button>
        <div>
          <p className="mb-2 text-sm font-medium">Quality</p>
          <div className="flex flex-wrap gap-2">
            {QUALITIES.map((q) => (
              <button key={q} className={chip(quality === q)} onClick={() => setQuality(q)}>
                {q}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Studio = full arrangement, reverb &amp; mastering. Cinematic = longer reverb, bigger
            dynamics. Draft = faster, simpler.
          </p>
        </div>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          disabled={busy > 0}
          onClick={() => void generateAB()}
        >
          <CopyPlus /> Generate A/B variations
        </Button>
        {busy > 0 && (
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-gold transition-all" style={{ width: `${busy * 100}%` }} />
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Real original song composed instantly in your browser — intro, verse, pre-chorus, chorus
          hook, bridge &amp; outro with style drums, bass, reverb and mastering, Free 45-second
          preview 3/day. Full songs: 1 min 5 credits, 2 min 10, 3 min 15 — WAV included, no extra
          download charge. Invite friends to earn credits. Song mode adds a warm guide vocal-line +
          full structured lyrics. Real human singing (English or Arabic) needs an external
          vocal/music API provider key (adapter ready, server-side only) — we never fake a singer.
        </p>
      </section>

      <section className="space-y-4" aria-label="Library">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <Music2 className="text-gold" /> Your creations
        </h2>
        {library.length === 0 && (
          <div className="surface p-8 text-center text-muted-foreground">
            No tracks yet. Describe a memory, pick a style, hit Generate — your first song appears
            here.
          </div>
        )}
        {library.map((c) => (
          <article key={c.id} className="surface space-y-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{c.title}</h3>
                <p className="text-sm capitalize text-muted-foreground">
                  {c.style} · {c.mood} · {c.tempo} BPM · {c.durationSec}s
                  {c.instrumental ? " · instrumental" : ""} · {c.quality ?? "Studio"}
                  {!isFullSong(c.durationSec) ? " · Preview" : " · Full song"}
                  {c.singer ? ` · ${c.singer}` : ""}
                </p>
              </div>
              <Button
                variant="gold"
                size="icon"
                aria-label={`Play ${c.title}`}
                onClick={() => void play(c)}
              >
                {playingId === c.id ? <Pause /> : <Play />}
              </Button>
            </div>
            <div className="flex h-12 items-end gap-[2px]" aria-hidden>
              {c.peaks.map((p, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-sm ${playingId === c.id ? "bg-gold" : "bg-gold/40"}`}
                  style={{ height: `${Math.max(8, p * 100)}%` }}
                />
              ))}
            </div>
            {c.sections && (
              <p className="text-xs text-muted-foreground">{c.sections.join(" → ")}</p>
            )}
            <p className="line-clamp-2 text-sm text-muted-foreground">“{c.prompt}”</p>
            {c.lyrics && (
              <details>
                <summary className="cursor-pointer text-sm text-gold">Lyrics</summary>
                <pre
                  dir={hasArabic(c.lyrics) ? "rtl" : undefined}
                  className={`mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed ${hasArabic(c.lyrics) ? "text-right" : ""}`}
                >
                  {c.lyrics}
                </pre>
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void download(c)}>
                <Download />{" "}
                {isFullSong(c.durationSec) ? "WAV (included)" : `WAV · ${DOWNLOAD_COST} credits`}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy > 0}
                onClick={() => void generate(c)}
              >
                <RefreshCw /> Remix variation
              </Button>
              <Button
                variant={c.rating === 1 ? "gold" : "outline"}
                size="sm"
                aria-label={`Love ${c.title}`}
                onClick={() => rate(c, 1)}
              >
                <ThumbsUp />
              </Button>
              <Button
                variant={c.rating === -1 ? "gold" : "outline"}
                size="sm"
                aria-label={`Not for me ${c.title}`}
                onClick={() => rate(c, -1)}
              >
                <ThumbsDown />
              </Button>
              {c.rating === 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy > 0}
                  onClick={() => void generate(c, c.seed + 1)}
                >
                  <Sparkles /> More like this
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => void share(c)}>
                <Share2 /> Share lyrics
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${c.title}`}
                onClick={() => save(libraryRef.current.filter((x) => x.id !== c.id))}
              >
                <Trash2 />
              </Button>
            </div>
            <ViralSharePanel song={c} />
          </article>
        ))}
      </section>
    </div>
    </div>
  );
}
