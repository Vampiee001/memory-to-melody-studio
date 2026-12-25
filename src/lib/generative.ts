// Instant Preview Engine v2: original generative songs rendered in-browser.
// Proper song form (intro/verse/pre-chorus/chorus/bridge/outro), repeating
// melodic hook motifs with variation, style-specific harmony/drums/bass,
// humanized performance, layered synth voices, reverb+delay sends and a
// mastered loudness-normalized mix. Seeded by prompt/style/mood/seed.
// No samples, no copyrighted melodies. Song mode = lyrics + warm guide
// vocal-line (formant-filtered synth), NOT a human singer; studio vocals
// need an external music API (providers.server.ts, server-side secrets).
import { encodeWav } from "./wav";

export const STYLES = [
  "Pop",
  "Lo-fi",
  "Cinematic",
  "Arabic Oud Fusion",
  "Khaleeji",
  "Arabic Pop",
  "Bollywood",
  "EDM",
  "Acoustic",
  "R&B Soul",
  "Rock",
  "Piano Ballad",
  "Afrobeats",
  "Ambient",
] as const;
export const MOODS = [
  "Joyful",
  "Romantic",
  "Nostalgic",
  "Calm",
  "Epic",
  "Hopeful",
  "Melancholy",
  "Celebration",
] as const;
export const QUALITIES = ["Draft", "Studio", "Cinematic"] as const;
export type Style = (typeof STYLES)[number];
export type Mood = (typeof MOODS)[number];
export type Quality = (typeof QUALITIES)[number];

export interface TrackSpec {
  title: string;
  prompt: string;
  style: Style;
  mood: Mood;
  tempo: number;
  durationSec: number;
  intensity: number; // 0..1 Beatoven-style
  instrumental: boolean;
  lyrics: string;
  seed: number;
  quality?: Quality;
  language?: "en" | "ar";
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T>(r: Rand, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)]!;

/* ---------------- Song form ---------------- */
export type SectionName =
  "Intro" | "Verse" | "Pre-Chorus" | "Chorus" | "Bridge" | "Final Chorus" | "Outro";
export interface SongSection {
  name: SectionName;
  startBar: number;
  bars: number;
  energy: number; // 0..1
}
const SECTION_ENERGY: Record<SectionName, number> = {
  Intro: 0.35,
  Verse: 0.6,
  "Pre-Chorus": 0.78,
  Chorus: 1,
  Bridge: 0.5,
  "Final Chorus": 1,
  Outro: 0.3,
};
/** Allocate bars to a real song form, scaled to the requested length. */
export function planSong(bars: number): SongSection[] {
  const template: [SectionName, number][] =
    bars <= 10
      ? [
          ["Intro", 1],
          ["Verse", 3],
          ["Chorus", 4],
          ["Outro", 1],
        ]
      : bars <= 20
        ? [
            ["Intro", 2],
            ["Verse", 4],
            ["Pre-Chorus", 2],
            ["Chorus", 4],
            ["Verse", 4],
            ["Chorus", 4],
            ["Outro", 2],
          ]
        : [
            ["Intro", 2],
            ["Verse", 8],
            ["Pre-Chorus", 4],
            ["Chorus", 8],
            ["Verse", 8],
            ["Pre-Chorus", 4],
            ["Chorus", 8],
            ["Bridge", 4],
            ["Final Chorus", 8],
            ["Outro", 2],
          ];
  const total = template.reduce((s, [, n]) => s + n, 0);
  const alloc = template.map(([name, n]) => ({
    name,
    bars: Math.max(1, Math.round((n / total) * bars)),
  }));
  let diff = bars - alloc.reduce((s, a) => s + a.bars, 0);
  // grow/shrink the longest verse/chorus sections first
  const order = [...alloc].sort((a, b) => b.bars - a.bars);
  let i = 0;
  while (diff !== 0 && order.length) {
    const a = order[i % order.length]!;
    if (diff > 0) {
      a.bars++;
      diff--;
    } else if (a.bars > 1) {
      a.bars--;
      diff++;
    }
    i++;
    if (i > 500) break;
  }
  let start = 0;
  return alloc.map((a) => {
    const s: SongSection = {
      name: a.name,
      startBar: start,
      bars: a.bars,
      energy: SECTION_ENERGY[a.name],
    };
    start += a.bars;
    return s;
  });
}

/* ---------------- Style profiles ---------------- */
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
  // Maqam colours (quarter-tones approximated to nearest semitone in 12-TET synth)
  bayati: [0, 1, 3, 5, 7, 8, 10],
  rast: [0, 2, 4, 5, 7, 9, 10],
  nahawand: [0, 2, 3, 5, 7, 8, 11],
  bhairavi: [0, 1, 3, 5, 7, 8, 10],
  penta: [0, 2, 4, 7, 9],
  minPenta: [0, 3, 5, 7, 10],
};
// Chord = semitone offsets from key root (extensions included for colour).
type Chord = number[];
const CH = {
  I: [0, 4, 7, 11],
  Iadd9: [0, 4, 7, 14],
  V: [7, 11, 14, 17],
  vi: [9, 12, 16, 19],
  IV: [5, 9, 12, 16],
  ii: [2, 5, 9, 12],
  iii: [4, 7, 11, 14],
  i: [0, 3, 7, 10],
  VI: [8, 12, 15, 19],
  III: [3, 7, 10, 14],
  VII: [10, 14, 17, 21],
  iv: [5, 8, 12, 15],
  v: [7, 10, 14, 17],
  bII: [1, 5, 8, 12],
  // hijaz / bhairavi colours
  hI: [0, 4, 7, 10],
  hVII: [10, 14, 17, 20],
  hVI: [8, 12, 15, 19],
  hV: [7, 11, 14, 17],
  bI: [0, 3, 7, 10],
  bVI: [8, 12, 15, 19],
  bVII: [10, 14, 17, 21],
  bV: [7, 10, 14, 17],
} satisfies Record<string, Chord>;

interface Profile {
  scale: number[];
  roots: number[];
  verseProg: Chord[];
  chorusProg: Chord[];
  bridgeProg: Chord[];
  swing: number; // 0..0.5 of a 16th
  drums:
    "pop" | "lofi" | "edm" | "rock" | "afro" | "ballad" | "cinematic" | "folk" | "darbuka" | "none";
  bass: "root8" | "syncopated" | "walking" | "fourFloor" | "sparse" | "octave";
  lead: "bright" | "warm" | "pluck" | "piano" | "supersaw" | "strings";
  comp: "piano" | "pluck" | "stab" | "arp" | "pad";
}
function profileFor(style: Style, mood: Mood): Profile {
  const sad = mood === "Melancholy" || mood === "Nostalgic";
  const base: Profile = {
    scale: SCALES.major,
    roots: [57, 60, 62],
    verseProg: [CH.vi, CH.IV, CH.I, CH.V],
    chorusProg: [CH.I, CH.V, CH.vi, CH.IV],
    bridgeProg: [CH.IV, CH.ii, CH.vi, CH.V],
    swing: 0,
    drums: "pop",
    bass: "root8",
    lead: "bright",
    comp: "piano",
  };
  switch (style) {
    case "Arabic Oud Fusion":
      return {
        ...base,
        scale: SCALES.hijaz,
        roots: [50, 53],
        verseProg: [CH.hI, CH.hVII, CH.hVI, CH.hV],
        chorusProg: [CH.hI, CH.hVI, CH.hVII, CH.hI],
        bridgeProg: [CH.hVI, CH.hVII, CH.hI, CH.hV],
        drums: "darbuka",
        bass: "sparse",
        lead: "pluck",
        comp: "pluck",
      };
    case "Khaleeji":
      return {
        ...base,
        scale: sad ? SCALES.bayati : SCALES.rast,
        roots: [50, 53],
        verseProg: [CH.hI, CH.hVII, CH.hVI, CH.hI],
        chorusProg: [CH.hI, CH.hVI, CH.hVII, CH.hI],
        bridgeProg: [CH.hVI, CH.hI, CH.hVII, CH.hV],
        swing: 0.08,
        drums: "darbuka", // samri-style dum/tek groove
        bass: "syncopated",
        lead: "pluck", // oud-like pluck
        comp: "pluck",
      };
    case "Arabic Pop":
      return {
        ...base,
        scale: SCALES.hijaz,
        roots: [53, 55],
        verseProg: [CH.hI, CH.hVI, CH.hVII, CH.hI],
        chorusProg: [CH.hI, CH.hVII, CH.hVI, CH.hV],
        bridgeProg: [CH.hVI, CH.hVII, CH.hI, CH.hI],
        drums: "darbuka",
        bass: "root8",
        lead: "bright",
        comp: "pluck",
      };
    case "Bollywood":
      return {
        ...base,
        scale: SCALES.bhairavi,
        roots: [52, 55],
        verseProg: [CH.bI, CH.bVI, CH.bVII, CH.bV],
        chorusProg: [CH.bI, CH.bVII, CH.bVI, CH.bVII],
        bridgeProg: [CH.bVI, CH.bV, CH.bI, CH.bVII],
        drums: "folk",
        bass: "syncopated",
        lead: "warm",
        comp: "arp",
      };
    case "Lo-fi":
      return {
        ...base,
        scale: SCALES.dorian,
        roots: [53, 55],
        verseProg: [CH.i, CH.iv, CH.VI, CH.VII],
        chorusProg: [CH.i, CH.VII, CH.VI, CH.iv],
        bridgeProg: [CH.VI, CH.iv, CH.i, CH.VII],
        swing: 0.35,
        drums: "lofi",
        bass: "sparse",
        lead: "warm",
        comp: "piano",
      };
    case "R&B Soul":
      return {
        ...base,
        scale: sad ? SCALES.minor : SCALES.major,
        roots: [55, 57],
        verseProg: sad ? [CH.i, CH.VI, CH.III, CH.VII] : [CH.Iadd9, CH.iii, CH.vi, CH.IV],
        chorusProg: sad ? [CH.VI, CH.VII, CH.i, CH.i] : [CH.IV, CH.Iadd9, CH.vi, CH.V],
        bridgeProg: [CH.ii, CH.V, CH.Iadd9, CH.vi],
        swing: 0.22,
        drums: "lofi",
        bass: "syncopated",
        lead: "warm",
        comp: "piano",
      };
    case "EDM":
      return {
        ...base,
        scale: SCALES.minor,
        roots: [53, 55],
        verseProg: [CH.i, CH.VI, CH.III, CH.VII],
        chorusProg: [CH.VI, CH.VII, CH.i, CH.i],
        bridgeProg: [CH.iv, CH.VI, CH.i, CH.VII],
        drums: "edm",
        bass: "fourFloor",
        lead: "supersaw",
        comp: "stab",
      };
    case "Rock":
      return {
        ...base,
        scale: SCALES.minPenta,
        roots: [52, 55],
        verseProg: [CH.i, CH.VII, CH.VI, CH.VII],
        chorusProg: [CH.i, CH.VI, CH.III, CH.VII],
        bridgeProg: [CH.VI, CH.iv, CH.i, CH.v],
        drums: "rock",
        bass: "root8",
        lead: "bright",
        comp: "stab",
      };
    case "Afrobeats":
      return {
        ...base,
        scale: SCALES.penta,
        roots: [57, 60],
        verseProg: [CH.I, CH.vi, CH.IV, CH.V],
        chorusProg: [CH.I, CH.IV, CH.vi, CH.V],
        bridgeProg: [CH.vi, CH.IV, CH.I, CH.V],
        swing: 0.12,
        drums: "afro",
        bass: "syncopated",
        lead: "pluck",
        comp: "pluck",
      };
    case "Cinematic":
      return {
        ...base,
        scale: SCALES.minor,
        roots: [50, 53],
        verseProg: [CH.i, CH.i, CH.VI, CH.iv],
        chorusProg: [CH.VI, CH.VII, CH.i, CH.i],
        bridgeProg: [CH.iv, CH.i, CH.VI, CH.VII],
        drums: "cinematic",
        bass: "sparse",
        lead: "strings",
        comp: "pad",
      };
    case "Piano Ballad":
      return {
        ...base,
        scale: sad ? SCALES.minor : SCALES.major,
        roots: [57, 60],
        verseProg: sad ? [CH.i, CH.VI, CH.III, CH.VII] : [CH.Iadd9, CH.vi, CH.IV, CH.V],
        chorusProg: sad ? [CH.VI, CH.III, CH.VII, CH.i] : [CH.IV, CH.V, CH.Iadd9, CH.vi],
        bridgeProg: [CH.ii, CH.V, CH.vi, CH.IV],
        drums: "ballad",
        bass: "walking",
        lead: "piano",
        comp: "piano",
      };
    case "Acoustic":
      return {
        ...base,
        scale: SCALES.penta,
        roots: [57, 60, 62],
        verseProg: [CH.I, CH.V, CH.vi, CH.IV],
        chorusProg: [CH.IV, CH.I, CH.V, CH.vi],
        bridgeProg: [CH.vi, CH.IV, CH.I, CH.V],
        swing: 0.08,
        drums: "folk",
        bass: "walking",
        lead: "pluck",
        comp: "pluck",
      };
    case "Ambient":
      return {
        ...base,
        scale: SCALES.major,
        roots: [55, 57],
        verseProg: [CH.Iadd9, CH.IV, CH.vi, CH.iii],
        chorusProg: [CH.IV, CH.Iadd9, CH.vi, CH.IV],
        bridgeProg: [CH.vi, CH.iii, CH.IV, CH.Iadd9],
        drums: "none",
        bass: "sparse",
        lead: "warm",
        comp: "pad",
      };
    default: // Pop
      return sad
        ? {
            ...base,
            scale: SCALES.minor,
            verseProg: [CH.i, CH.VI, CH.III, CH.VII],
            chorusProg: [CH.VI, CH.VII, CH.i, CH.i],
            bridgeProg: [CH.iv, CH.VI, CH.VII, CH.i],
          }
        : base;
  }
}

/* ---------------- Melodic motifs (the hook) ---------------- */
export interface MotifEvent {
  step: number; // 16th-note step in a 2-bar phrase (0..31)
  degree: number; // scale degree (can exceed one octave)
  lenSteps: number;
  accent: number; // 0..1
}
// Hand-shaped contours (degree offsets) — singable, mostly stepwise with
// one leap to the hook note, ending on a stable tone. Original patterns.
const CONTOURS: number[][] = [
  [4, 5, 7, 5, 4, 2, 4, 4],
  [7, 5, 4, 5, 7, 9, 7, 5],
  [2, 4, 5, 7, 5, 4, 2, 4],
  [9, 7, 5, 7, 4, 5, 4, 2],
  [4, 4, 5, 7, 9, 7, 5, 4],
  [5, 7, 9, 7, 5, 4, 5, 7],
];
const RHYTHMS: number[][] = [
  [0, 4, 8, 12, 16, 20, 24, 28],
  [0, 4, 6, 12, 16, 20, 24, 26],
  [0, 2, 4, 8, 16, 18, 20, 24],
  [0, 4, 8, 10, 16, 20, 24, 28],
  [0, 6, 8, 12, 16, 22, 24, 28],
];
export function makeMotif(r: Rand, density: number): MotifEvent[] {
  const contour = pick(r, CONTOURS);
  const rhythm = pick(r, RHYTHMS);
  const shift = pick(r, [0, 0, 1, -1]);
  return contour
    .map((d, i) => ({
      step: rhythm[i]!,
      degree: d + shift,
      lenSteps: i === contour.length - 1 ? 6 : pick(r, [2, 3, 4, 4]),
      accent: i % 4 === 0 ? 1 : 0.75 + r() * 0.2,
    }))
    .filter((_, i) => i === 0 || r() < density + 0.35);
}
/** Variation: keep the hook recognisable, change the ending (call→response). */
function varyMotif(
  motif: MotifEvent[],
  r: Rand,
  kind: "same" | "answer" | "lift" | "sparse",
): MotifEvent[] {
  if (kind === "same") return motif;
  return motif
    .filter((_, i) => kind !== "sparse" || i % 2 === 0)
    .map((e, i, arr) => {
      let degree = e.degree;
      if (kind === "lift") degree += i >= arr.length - 4 ? 2 : 0;
      if (kind === "answer" && i >= arr.length - 3)
        degree = [4, 2, 0][i - (arr.length - 3)] ?? degree;
      return { ...e, degree, accent: e.accent * (0.9 + r() * 0.15) };
    });
}

const mf = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
function degreeMidi(root: number, scale: number[], degree: number): number {
  const oct = Math.floor(degree / scale.length);
  const idx = ((degree % scale.length) + scale.length) % scale.length;
  return root + 12 + scale[idx]! + 12 * oct;
}
/** Snap a melody note to the nearest chord tone (strong beats stay consonant). */
function snapToChord(midi: number, root: number, chord: Chord): number {
  const pcs = chord.map((c) => (((root + c) % 12) + 12) % 12);
  let best = midi;
  let bestDist = 99;
  for (let d = -3; d <= 3; d++) {
    if (pcs.includes((((midi + d) % 12) + 12) % 12) && Math.abs(d) < bestDist) {
      best = midi + d;
      bestDist = Math.abs(d);
    }
  }
  return best;
}

/* ---------------- Loudness ---------------- */
export function measurePeakRms(channels: Float32Array[]): { peak: number; rms: number } {
  let peak = 0;
  let sum = 0;
  let n = 0;
  for (const ch of channels)
    for (let i = 0; i < ch.length; i += 2) {
      const v = Math.abs(ch[i]!);
      if (v > peak) peak = v;
      sum += ch[i]! * ch[i]!;
      n++;
    }
  return { peak, rms: n ? Math.sqrt(sum / n) : 0 };
}
/** Normalize to a healthy loudness: RMS target with a hard peak ceiling. */
export function masterLoudness(channels: Float32Array[], targetRms = 0.16, ceilingDb = -1): void {
  const { peak, rms } = measurePeakRms(channels);
  if (!peak || !rms) return;
  const ceiling = Math.pow(10, ceilingDb / 20);
  const gain = Math.min(targetRms / rms, ceiling / peak);
  for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] = ch[i]! * gain;
  // gentle fade in/out to avoid clicks
  const fade = Math.min(2205, Math.floor(channels[0]!.length / 4));
  for (const ch of channels)
    for (let i = 0; i < fade; i++) {
      const g = i / fade;
      ch[i] = ch[i]! * g;
      ch[ch.length - 1 - i] = ch[ch.length - 1 - i]! * g;
    }
}

export interface Rendered {
  blob: Blob;
  peaks: number[];
  durationSec: number;
  sections: SongSection[];
}

export async function renderTrack(
  spec: TrackSpec,
  onProgress?: (p: number) => void,
): Promise<Rendered> {
  const sr = 44100;
  const dur = Math.max(10, Math.min(180, spec.durationSec));
  const quality: Quality = spec.quality ?? "Studio";
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
  const rand = rng(hashSeed(`${spec.prompt}|${spec.style}|${spec.mood}|${spec.seed}`));
  const prof = profileFor(spec.style, spec.mood);
  const root = pick(rand, prof.roots);
  const beat = 60 / spec.tempo;
  const bar = beat * 4;
  const step16 = beat / 4;
  const bars = Math.max(4, Math.floor(dur / bar));
  const sections = planSong(bars);
  const sectionAt = (b: number) =>
    sections.find((s) => b >= s.startBar && b < s.startBar + s.bars) ??
    sections[sections.length - 1]!;
  const human = () => (rand() - 0.5) * 0.012; // ±6ms timing
  const vel = () => 0.88 + rand() * 0.24;

  /* ---- Master chain: bus -> glue comp -> limiter -> out; reverb/delay sends ---- */
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -18;
  glue.ratio.value = 3;
  glue.attack.value = 0.01;
  glue.release.value = 0.24;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  master.connect(glue).connect(limiter).connect(ctx.destination);

  // generated stereo impulse reverb
  const reverb = ctx.createConvolver();
  {
    const len = Math.floor(sr * (quality === "Cinematic" ? 3.2 : 2.1));
    const ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    reverb.buffer = ir;
  }
  const reverbWet = ctx.createGain();
  reverbWet.gain.value = quality === "Draft" ? 0.5 : 0.85;
  const reverbIn = ctx.createGain();
  reverbIn.connect(reverb).connect(reverbWet).connect(master);
  // dotted-eighth delay with filtered feedback
  const delay = ctx.createDelay(1);
  delay.delayTime.value = beat * 0.75;
  const delayFb = ctx.createGain();
  delayFb.gain.value = 0.32;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = "lowpass";
  delayFilter.frequency.value = 3200;
  const delayWet = ctx.createGain();
  delayWet.gain.value = 0.5;
  const delayIn = ctx.createGain();
  delayIn.connect(delay);
  delay.connect(delayFilter).connect(delayFb).connect(delay);
  delay.connect(delayWet).connect(master);

  const padBus = ctx.createGain(); // ducked by kicks (sidechain feel)
  padBus.connect(master);

  interface VoiceOpts {
    vol: number;
    pan?: number;
    attack?: number;
    decay?: number; // seconds to near-silence; default = len
    filter?: number; // lowpass cutoff Hz
    layers?: [OscillatorType, number, number][]; // wave, detune cents, gain share
    vibrato?: number; // Hz depth in cents
    reverb?: number;
    delaySend?: number;
    formant?: boolean;
    bus?: AudioNode;
    glideFrom?: number; // midi to glide from (guide vocal / oud)
  }
  const voice = (midi: number, t: number, len: number, o: VoiceOpts) => {
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    p.pan.value = o.pan ?? 0;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(o.filter ?? 6500, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(400, (o.filter ?? 6500) * 0.45), t + len);
    const attack = o.attack ?? 0.015;
    const decay = o.decay ?? len;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.vol, t + attack);
    g.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, o.vol * 0.35),
      t + Math.min(len, attack + decay * 0.6),
    );
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.08);
    f.connect(g).connect(p);
    p.connect(o.bus ?? master);
    if (o.reverb) {
      const s = ctx.createGain();
      s.gain.value = o.reverb;
      p.connect(s).connect(reverbIn);
    }
    if (o.delaySend) {
      const s = ctx.createGain();
      s.gain.value = o.delaySend;
      p.connect(s).connect(delayIn);
    }
    if (o.formant) {
      // parallel vowel-ish resonances -> warmer guide vocal-line
      for (const [freq, q, amt] of [
        [730, 6, 0.5],
        [1090, 9, 0.3],
        [2440, 12, 0.12],
      ] as const) {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = freq;
        bp.Q.value = q;
        const bg = ctx.createGain();
        bg.gain.value = amt;
        g.connect(bp).connect(bg).connect(p);
      }
    }
    const layers = o.layers ?? [["sine", 0, 1] as [OscillatorType, number, number]];
    for (const [type, detune, share] of layers) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.detune.value = detune;
      if (o.glideFrom !== undefined && Math.abs(o.glideFrom - midi) <= 7) {
        osc.frequency.setValueAtTime(mf(o.glideFrom), t);
        osc.frequency.exponentialRampToValueAtTime(mf(midi), t + 0.09);
      } else osc.frequency.value = mf(midi);
      if (o.vibrato) {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 5.2;
        const lfoG = ctx.createGain();
        lfoG.gain.setValueAtTime(0, t);
        lfoG.gain.linearRampToValueAtTime(o.vibrato, t + Math.min(0.45, len));
        lfo.connect(lfoG).connect(osc.detune);
        lfo.start(t);
        lfo.stop(t + len + 0.1);
      }
      const lg = ctx.createGain();
      lg.gain.value = share;
      osc.connect(lg).connect(f);
      osc.start(t);
      osc.stop(t + len + 0.12);
    }
  };

  const leadLayers: Record<Profile["lead"], VoiceOpts["layers"]> = {
    bright: [
      ["triangle", 0, 0.8],
      ["sine", 1200, 0.18],
      ["sawtooth", -6, 0.12],
    ],
    warm: [
      ["sine", 0, 0.85],
      ["triangle", 4, 0.3],
    ],
    pluck: [
      ["triangle", 0, 0.9],
      ["sine", 1200, 0.25],
    ],
    piano: [
      ["triangle", 0, 0.75],
      ["sine", 1200, 0.3],
      ["sine", 1902, 0.08],
    ],
    supersaw: [
      ["sawtooth", -14, 0.4],
      ["sawtooth", 0, 0.45],
      ["sawtooth", 14, 0.4],
    ],
    strings: [
      ["sawtooth", -8, 0.4],
      ["sawtooth", 8, 0.4],
      ["triangle", 0, 0.3],
    ],
  };

  /* ---- Drums ---- */
  const noiseBuf = ctx.createBuffer(1, sr, sr);
  {
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < sr; i++) nd[i] = rand() * 2 - 1;
  }
  const noiseHit = (
    t: number,
    vol: number,
    type: BiquadFilterType,
    freq: number,
    len: number,
    q = 0.8,
  ) => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.playbackRate.value = 0.9 + rand() * 0.2;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(master);
    const send = ctx.createGain();
    send.gain.value = 0.12;
    g.connect(send).connect(reverbIn);
    s.start(t, rand() * 0.5);
    s.stop(t + len + 0.05);
  };
  const drum = (
    t: number,
    kind: "kick" | "hat" | "openHat" | "snare" | "clap" | "shaker" | "tom",
    vol: number,
    tomMidi = 45,
  ) => {
    if (kind === "kick") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.26);
      // sidechain-ish pad duck
      padBus.gain.setValueAtTime(0.72, t);
      padBus.gain.setTargetAtTime(1, t + 0.02, 0.09);
    } else if (kind === "tom") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(mf(tomMidi) * 1.4, t);
      o.frequency.exponentialRampToValueAtTime(mf(tomMidi), t + 0.09);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.32);
    } else if (kind === "hat") noiseHit(t, vol, "highpass", 7800, 0.045);
    else if (kind === "openHat") noiseHit(t, vol, "highpass", 7200, 0.28);
    else if (kind === "shaker") noiseHit(t, vol, "highpass", 5200, 0.09);
    else if (kind === "clap") {
      for (let i = 0; i < 3; i++)
        noiseHit(
          t + i * 0.012,
          vol * (i === 2 ? 1 : 0.6),
          "bandpass",
          1500,
          i === 2 ? 0.22 : 0.05,
          1.4,
        );
    } else {
      noiseHit(t, vol, "bandpass", 1900, 0.16, 0.7);
      voice(62, t, 0.09, { vol: vol * 0.35, layers: [["triangle", 0, 1]], filter: 2400 });
    }
  };
  // 16-step patterns per genre: k=kick s=snare c=clap h=hat H=open hat x=shaker
  const PATTERNS: Record<Profile["drums"], string[]> = {
    pop: ["k.h.s.h.k.k.s.h.", "k.h.s.hhk..s.hH."],
    lofi: ["k...s..hk.....s.", "k..h..s...k.s.h."],
    edm: ["k.hck.hck.hck.hc", "k.hck.hck.hck.hH"],
    rock: ["k.h.s.hhk.h.s.hh", "k.h.s.hhk.k.s.h."],
    afro: ["k.xxk.xxs.xxk.xx", "k.xxs.xxk.xxk.xs"],
    ballad: ["....s.......s...", "k...s.......s.h."],
    cinematic: ["k.......k.......", "k...t...k...t..."],
    folk: ["k.x.s.xxk.x.s.xx", "k.x.s.xxk.xxs.xx"],
    // darbuka: k=dum (low), s=tek (rim), x=ka/shaker — wahda & khaleeji grooves
    darbuka: ["k..sk..sk.s.k.s.", "k.xsk.xsk.xsk.xs"],
    none: ["................"],
  };

  /* ---- Motifs ---- */
  const hook = makeMotif(rand, 0.95);
  const verseMotif = makeMotif(rand, 0.55);
  const bridgeMotif = makeMotif(rand, 0.4);

  const chordFor = (section: SongSection, barInSection: number): Chord => {
    const prog =
      section.name === "Chorus" || section.name === "Final Chorus"
        ? prof.chorusProg
        : section.name === "Bridge"
          ? prof.bridgeProg
          : prof.verseProg;
    return prog[barInSection % prog.length]!;
  };

  for (let b = 0; b < bars; b++) {
    const section = sectionAt(b);
    const bis = b - section.startBar;
    const t0 = b * bar;
    const chord = chordFor(section, bis);
    const energy = section.energy * (0.45 + spec.intensity * 0.65);
    const isChorus = section.name === "Chorus" || section.name === "Final Chorus";
    const lastBarOfSection = bis === section.bars - 1;
    const swingOff = (step: number) => (step % 2 === 1 ? prof.swing * step16 : 0);

    /* Pads / strings — wide, slow, ducked by kick */
    if (quality !== "Draft" || section.energy > 0.5) {
      chord.slice(0, 4).forEach((c, i) => {
        voice(root - 12 + c, t0, bar * 1.08, {
          vol: 0.045 * energy * (prof.comp === "pad" ? 1.5 : 1),
          pan: [-0.55, -0.2, 0.2, 0.55][i] ?? 0,
          attack: section.name === "Intro" || prof.comp === "pad" ? bar * 0.4 : 0.12,
          layers:
            prof.lead === "strings" || prof.comp === "pad"
              ? [
                  ["sawtooth", -9, 0.35],
                  ["sawtooth", 9, 0.35],
                  ["triangle", 0, 0.4],
                ]
              : [
                  ["triangle", -5, 0.5],
                  ["triangle", 5, 0.5],
                ],
          filter: 1800 + energy * 1600,
          reverb: 0.5,
          bus: padBus,
        });
      });
    }

    /* Comping — piano/pluck/stab/arp pattern, style-shaped */
    const compSteps =
      prof.comp === "stab" && isChorus
        ? [0, 6, 8, 14]
        : prof.comp === "arp"
          ? [0, 2, 4, 6, 8, 10, 12, 14]
          : prof.comp === "pad"
            ? []
            : section.energy < 0.45
              ? [0, 8]
              : [0, 4, 8, 12];
    compSteps.forEach((step, i) => {
      const tones = prof.comp === "stab" ? chord.slice(0, 3) : [chord[i % chord.length]!];
      for (const c of tones)
        voice(
          root + c,
          t0 + step * step16 + swingOff(step) + human(),
          beat * (prof.comp === "arp" ? 0.4 : 0.85),
          {
            vol: (prof.comp === "stab" ? 0.05 : 0.075) * energy * vel(),
            pan: i % 2 ? 0.32 : -0.32,
            attack: 0.004,
            decay: prof.comp === "pluck" ? 0.28 : 0.7,
            layers: prof.comp === "pluck" ? leadLayers.pluck! : leadLayers.piano!,
            filter: 4200,
            reverb: 0.22,
            delaySend: prof.comp === "arp" ? 0.25 : 0.08,
          },
        );
    });

    /* Bass — follows chord root, style pattern */
    const bassRoot = root - 24 + chord[0]!;
    const bassSteps: [number, number][] =
      prof.bass === "fourFloor"
        ? [
            [0, 0],
            [4, 0],
            [8, 0],
            [12, 0],
            [14, 12],
          ]
        : prof.bass === "syncopated"
          ? [
              [0, 0],
              [3, 0],
              [6, 12],
              [8, 0],
              [11, 7],
              [14, 10],
            ]
          : prof.bass === "walking"
            ? [
                [0, 0],
                [4, 7],
                [8, 12],
                [12, 11],
              ]
            : prof.bass === "octave"
              ? [
                  [0, 0],
                  [2, 12],
                  [4, 0],
                  [6, 12],
                  [8, 0],
                  [10, 12],
                  [12, 0],
                  [14, 12],
                ]
              : prof.bass === "sparse"
                ? [
                    [0, 0],
                    [8, 7],
                  ]
                : [
                    [0, 0],
                    [2, 0],
                    [4, 0],
                    [6, 0],
                    [8, 0],
                    [10, 0],
                    [12, 0],
                    [14, 7],
                  ];
    if (section.name !== "Intro" || bis > 0)
      for (const [step, interval] of bassSteps) {
        if (section.energy < 0.45 && step % 8 !== 0) continue;
        voice(bassRoot + interval, t0 + step * step16 + swingOff(step) + human(), step16 * 3.4, {
          vol: 0.21 * energy * vel(),
          attack: 0.006,
          decay: 0.32,
          layers: [
            ["sine", 0, 0.9],
            ["triangle", 0, 0.35],
          ],
          filter: 900,
        });
      }

    /* Drums — genre pattern, section dynamics, fill into next section */
    if (prof.drums !== "none" && spec.intensity > 0.12 && section.name !== "Intro") {
      const pat = PATTERNS[prof.drums][bis % PATTERNS[prof.drums].length]!;
      const drumVol = section.name === "Bridge" ? 0.55 : 1;
      for (let step = 0; step < 16; step++) {
        const ch = pat[step]!;
        const t = t0 + step * step16 + swingOff(step) + human() * 0.6;
        const accent = step % 4 === 0 ? 1 : 0.72;
        if (ch === "k") drum(t, "kick", 0.55 * energy * drumVol * vel());
        else if (ch === "s") drum(t, "snare", 0.3 * energy * drumVol * vel());
        else if (ch === "c") drum(t, "clap", 0.22 * energy * drumVol * vel());
        else if (ch === "h") drum(t, "hat", 0.09 * energy * accent * vel());
        else if (ch === "H") drum(t, "openHat", 0.1 * energy * vel());
        else if (ch === "x") drum(t, "shaker", 0.07 * energy * accent * vel());
        else if (ch === "t") drum(t, "tom", 0.3 * energy * vel(), root - 7);
      }
      if (lastBarOfSection && b < bars - 1 && section.name !== "Outro") {
        // tom/snare fill over the last beat, rising into the next section
        [12, 13, 14, 15].forEach((step, i) =>
          drum(
            t0 + step * step16,
            i < 2 ? "tom" : "snare",
            (0.16 + i * 0.07) * energy,
            root - 12 + i * 4,
          ),
        );
        drum(t0 + bar, "kick", 0.6 * energy);
        if (isChorus || section.name === "Pre-Chorus") drum(t0 + bar, "openHat", 0.12 * energy);
      }
    }

    /* Melody — motif phrases (2 bars), hook repeats in every chorus */
    if (bis % 2 === 0) {
      const phraseIdx = Math.floor(bis / 2);
      let motif: MotifEvent[];
      let leadVol = 0.17;
      if (isChorus) motif = varyMotif(hook, rand, phraseIdx % 2 === 0 ? "same" : "answer");
      else if (section.name === "Pre-Chorus") motif = varyMotif(verseMotif, rand, "lift");
      else if (section.name === "Bridge") motif = varyMotif(bridgeMotif, rand, "sparse");
      else if (section.name === "Intro" || section.name === "Outro") {
        motif = varyMotif(hook, rand, "sparse");
        leadVol = 0.13;
      } else motif = varyMotif(verseMotif, rand, phraseIdx % 2 === 0 ? "same" : "answer");

      let prevMidi: number | undefined;
      for (const e of motif) {
        const barOfEvent = Math.floor(e.step / 16);
        const evChord = chordFor(section, bis + barOfEvent);
        let midi = degreeMidi(root, prof.scale, e.degree);
        if (e.step % 8 === 0) midi = snapToChord(midi, root, evChord);
        const t = t0 + e.step * step16 + swingOff(e.step) + human();
        const len = Math.max(beat * 0.42, e.lenSteps * step16 * 0.92);
        const vol = leadVol * energy * e.accent * vel();
        if (spec.instrumental) {
          voice(midi, t, len, {
            vol,
            attack: prof.lead === "strings" ? 0.09 : 0.012,
            decay: prof.lead === "pluck" ? 0.5 : len,
            layers: leadLayers[prof.lead]!,
            filter: prof.lead === "supersaw" ? 5200 : 6800,
            vibrato: prof.lead === "strings" ? 14 : 7,
            reverb: 0.34,
            delaySend: 0.2,
            ...(prof.lead === "pluck" && prevMidi !== undefined ? { glideFrom: prevMidi } : {}),
          });
        } else {
          // Guide vocal-line: warm formant synth with vibrato + glide,
          // doubled softly by the lead instrument underneath.
          // Arabic mode: melisma-like grace notes (upper-neighbour turn into
          // the note, tail ornament on long notes) — ornamented guide line,
          // NOT a real human Arabic singer.
          const arabicGuide = isArabicStyle(spec.style) || spec.language === "ar";
          if (arabicGuide && e.accent > 0.7) {
            const grace = degreeMidi(root, prof.scale, e.degree + 1);
            voice(grace, Math.max(0, t - step16 * 0.55), step16 * 0.6, {
              vol: vol * 0.55,
              attack: 0.02,
              layers: [
                ["sine", 0, 0.85],
                ["sawtooth", 0, 0.25],
              ],
              filter: 2400,
              vibrato: 18,
              formant: true,
              reverb: 0.4,
              ...(prevMidi !== undefined ? { glideFrom: prevMidi } : {}),
            });
            if (e.lenSteps >= 4) {
              const tail = degreeMidi(root, prof.scale, e.degree - 1);
              voice(tail, t + len * 0.78, len * 0.22, {
                vol: vol * 0.5,
                attack: 0.02,
                layers: [
                  ["sine", 0, 0.85],
                  ["sawtooth", 0, 0.22],
                ],
                filter: 2300,
                vibrato: 20,
                formant: true,
                reverb: 0.42,
                glideFrom: midi,
              });
            }
          }
          voice(midi, t, len, {
            vol: vol * 1.15,
            attack: 0.045,
            layers: [
              ["sawtooth", 0, 0.32],
              ["sine", 0, 0.85],
              ["triangle", 1200, 0.12],
            ],
            filter: 2600,
            vibrato: 22,
            formant: true,
            reverb: 0.42,
            delaySend: 0.24,
            ...(prevMidi !== undefined ? { glideFrom: prevMidi } : {}),
          });
          voice(midi, t, len, {
            vol: vol * 0.32,
            pan: 0.18,
            layers: leadLayers[prof.lead]!,
            filter: 5600,
            reverb: 0.25,
          });
        }
        prevMidi = midi;
      }
      // harmony third above the hook in choruses (quality permitting)
      if (isChorus && quality !== "Draft") {
        for (const e of motif.filter((_, i) => i % 2 === 0)) {
          const midi = degreeMidi(root, prof.scale, e.degree + 2);
          voice(
            midi,
            t0 + e.step * step16 + swingOff(e.step),
            Math.max(beat * 0.4, e.lenSteps * step16 * 0.9),
            {
              vol: 0.055 * energy * e.accent,
              pan: -0.3,
              attack: 0.03,
              layers: leadLayers.warm!,
              filter: 4200,
              reverb: 0.45,
              delaySend: 0.15,
            },
          );
        }
      }
    }
    if (onProgress && b % 2 === 0) onProgress(Math.min(0.92, (b / bars) * 0.92));
  }

  const buf = await ctx.startRendering();
  onProgress?.(1);
  // copy channels, then master loudness on the copies we actually encode
  const chans = [new Float32Array(buf.getChannelData(0)), new Float32Array(buf.getChannelData(1))];
  masterLoudness(chans, quality === "Draft" ? 0.13 : 0.16, -1);
  const peaks: number[] = [];
  const N = 72;
  const step = Math.floor(chans[0]!.length / N);
  for (let i = 0; i < N; i++) {
    let m = 0;
    for (let j = 0; j < step; j += 64) m = Math.max(m, Math.abs(chans[0]![i * step + j] ?? 0));
    peaks.push(m);
  }
  return {
    blob: new Blob([encodeWav(chans, sr) as BlobPart], { type: "audio/wav" }),
    peaks,
    durationSec: dur,
    sections,
  };
}

/* ---------------- Lyrics ---------------- */
const HOOK_LINES: Record<string, [string, string]> = {
  Joyful: ["Hold this moment, let it shine", "Every heartbeat right on time"],
  Romantic: ["Hold me close in the fading light", "Every heartbeat feels so right"],
  Nostalgic: ["Hold this memory, let it sing", "Every heartbeat, everything"],
  Calm: ["Breathe it in and let it stay", "Every heartbeat finds its way"],
  Epic: ["Raise this moment to the sky", "Every heartbeat flying high"],
  Hopeful: ["Hold this promise, let it grow", "Every heartbeat starts to glow"],
  Melancholy: ["Hold this memory through the rain", "Every heartbeat knows the pain"],
  Celebration: ["Raise your hands and let it shine", "Every heartbeat right on time"],
};
export const ARABIC_STYLES: Style[] = ["Arabic Oud Fusion", "Khaleeji", "Arabic Pop"];
export const isArabicStyle = (style: Style) => ARABIC_STYLES.includes(style);
export const hasArabic = (text: string) => /[\u0600-\u06FF]/.test(text);
const AR_HOOK: Record<string, [string, string]> = {
  Joyful: ["خلّي اللحظة تنوّر دربنا", "كل نبضة قلب تقرّبنا"],
  Romantic: ["قرّب مني في ضيّ المسا", "كل نبضة فيك ما تُنسى"],
  Nostalgic: ["خلّي الذكرى تغنّي لنا", "كل نبضة ترجع بنا"],
  Calm: ["خذ نفسك وخلّي الهدوء", "كل نبضة نور وصفاء"],
  Epic: ["ارفع حلمك فوق السما", "كل نبضة تصنع مجدنا"],
  Hopeful: ["خلّي الوعد يكبر معنا", "كل نبضة تفتح بابنا"],
  Melancholy: ["خلّي الذكرى تمرّ بهدوء", "كل نبضة تحكي الشوق"],
  Celebration: ["ارفع ايدك وغنّي معنا", "كل نبضة فرحة لنا"],
};
/** Original Arabic lyrics, structured, repeating hook. */
export function draftArabicLyrics(prompt: string, mood: Mood, title?: string): string {
  const theme = hasArabic(prompt)
    ? prompt.trim().replace(/\s+/g, " ").slice(0, 80)
    : "ذكرى غالية في قلوبنا";
  const songTitle = title?.trim() || (hasArabic(prompt) ? suggestTitle(prompt) : "ذكرى ذهبية");
  const [h1, h2] = AR_HOOK[mood] ?? AR_HOOK["Nostalgic"]!;
  const chorus = `[الكورس]\n${h1}\n${h2}\n${songTitle}، لقينا طريقنا\nهذي أغنيتنا، تبقى معنا`;
  return [
    `[المقطع الأول]\nلسّا أشوفها بوضوح — ${theme}\nكل لحظة صغيرة تقرّبني منك\nالوقت يمرّ والإحساس باقي\nمكتوب بالذهب على أيامنا`,
    `[قبل الكورس]\nوإذا جاء الليل بهدوء\nفي قلوبنا نور ما يطفي`,
    chorus,
    `[المقطع الثاني]\nوجوه وأماكن أحملها داخلي\nالحب نهر ونمشي مع التيار\nلو بكرة أخذنا بعيد\nهذا اللحن يخلّيك قريب`,
    `[قبل الكورس]\nولو الطريق صار صعب\nصوتك هو بيتي وقلبي`,
    chorus,
    `[الجسر]\nفي ضيّ المسا وفي هدوء الليل\nكل طريق يرجّعني إليك\nقولها مرة، قولها بصدق\n${songTitle} — أنا عندك`,
    `[الكورس الأخير]\n${h1}\n${h2}\n${songTitle}، لقينا طريقنا\nهذي أغنيتنا، تبقى معنا\n${h1}\nهذي أغنيتنا، تبقى معنا`,
    `[الخاتمة]\n${songTitle}… تبقى معنا`,
  ].join("\n\n");
}
/** Original structured lyrics: verse/pre-chorus/chorus/bridge/outro, rhymed
 *  couplets, repeating hook, theme woven from the user's own prompt.
 *  Arabic prompt or language="ar" → original Arabic lyrics. */
export function draftLyrics(
  prompt: string,
  mood: Mood,
  title?: string,
  language?: "en" | "ar",
): string {
  if (language === "ar" || hasArabic(prompt)) return draftArabicLyrics(prompt, mood, title);
  const theme = (
    prompt.trim().replace(/\s+/g, " ").slice(0, 80) || "the days we keep returning to"
  ).replace(/[.!?]+$/, "");
  const songTitle = title?.trim() || suggestTitle(prompt);
  const [hook1, hook2] = HOOK_LINES[mood] ?? HOOK_LINES["Nostalgic"]!;
  const glow = mood === "Melancholy" || mood === "Nostalgic" ? "fading light" : "morning light";
  const chorus = `[Chorus]\n${hook1}\n${hook2}\n${songTitle}, we found our way\nThis is our song, here to stay`;
  return [
    `[Verse 1]\nI still see it clear — ${theme}\nEvery little moment pulling me near\nTime moves on but the feeling stays\nWritten in gold on our yesterdays`,
    `[Pre-Chorus]\nAnd if the night comes falling slow\nThere's a light in us that still will glow`,
    chorus,
    `[Verse 2]\nFaces and places I carry inside\nLove is the river, we ride the tide\nIf tomorrow takes us far from here\nThis melody will keep you near`,
    `[Pre-Chorus]\nAnd if the road turns hard to see\nYour voice is still the home in me`,
    chorus,
    `[Bridge]\nIn the ${glow}, in the quiet blue\nEvery road I take leads back to you\nSay it once, say it true\n${songTitle} — I'm home with you`,
    `[Final Chorus]\n${hook1}\n${hook2}\n${songTitle}, we found our way\nThis is our song, here to stay\n${hook1}\nThis is our song, here to stay`,
    `[Outro]\n${songTitle}… here to stay`,
  ].join("\n\n");
}
export function suggestTitle(prompt: string): string {
  const stop = new Set([
    "with",
    "from",
    "that",
    "this",
    "when",
    "where",
    "over",
    "under",
    "about",
    "into",
    "your",
    "mine",
    "ours",
    "very",
    "just",
    "like",
  ]);
  if (hasArabic(prompt)) {
    const ar = prompt
      .replace(/[^\u0600-\u06FF ]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);
    if (ar.length) return ar.slice(0, 3).join(" ");
  }
  const words = prompt
    .replace(/[^a-zA-Z ]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stop.has(w.toLowerCase()));
  if (!words.length) return "Golden Memory";
  const pickWords = words.slice(0, 3).map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase());
  return pickWords.join(" ");
}
