// Instant Preview Engine: original generative music rendered in-browser with WebAudio.
// Seeded by prompt/style/mood so every memory makes a unique track. No samples,
// no copyrighted melodies. Studio singing vocals need an external music API
// (see providers.server.ts adapter registry, server-side secrets only).
import { encodeWav, normalizePeak } from "./wav";

export const STYLES = [
  "Pop",
  "Lo-fi",
  "Cinematic",
  "Arabic Oud Fusion",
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
export type Style = (typeof STYLES)[number];
export type Mood = (typeof MOODS)[number];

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

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10], // Arabic colour
  bhairavi: [0, 1, 3, 5, 7, 8, 10],
  penta: [0, 2, 4, 7, 9],
};
function scaleFor(style: Style, mood: Mood): { scale: number[]; root: number; prog: number[][] } {
  const sad = mood === "Melancholy" || mood === "Nostalgic";
  if (style === "Arabic Oud Fusion")
    return {
      scale: SCALES.hijaz,
      root: 50,
      prog: [
        [0, 4, 7],
        [8, 0, 3],
        [5, 8, 0],
        [7, 11, 2],
      ],
    };
  if (style === "Bollywood")
    return {
      scale: SCALES.bhairavi,
      root: 52,
      prog: [
        [0, 3, 7],
        [8, 0, 3],
        [10, 2, 5],
        [7, 10, 2],
      ],
    };
  if (sad || style === "Lo-fi" || style === "Piano Ballad")
    return {
      scale: SCALES.minor,
      root: 57,
      prog: [
        [0, 3, 7],
        [8, 0, 3],
        [3, 7, 10],
        [10, 2, 5],
      ],
    }; // i VI III VII
  if (style === "Cinematic" || mood === "Epic")
    return {
      scale: SCALES.minor,
      root: 50,
      prog: [
        [0, 3, 7],
        [0, 3, 7],
        [8, 0, 3],
        [5, 8, 0],
      ],
    };
  return {
    scale: SCALES.major,
    root: 60,
    prog: [
      [0, 4, 7],
      [7, 11, 2],
      [9, 0, 4],
      [5, 9, 0],
    ],
  }; // I V vi IV
}
const mf = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export interface Rendered {
  blob: Blob;
  peaks: number[];
  durationSec: number;
}

export async function renderTrack(
  spec: TrackSpec,
  onProgress?: (p: number) => void,
): Promise<Rendered> {
  const sr = 44100,
    dur = Math.max(10, Math.min(180, spec.durationSec));
  const ctx = new OfflineAudioContext(2, sr * dur, sr);
  const rand = rng(hashSeed(`${spec.prompt}|${spec.style}|${spec.mood}|${spec.seed}`));
  const { scale, root, prog } = scaleFor(spec.style, spec.mood);
  const beat = 60 / spec.tempo,
    bar = beat * 4,
    bars = Math.ceil(dur / bar);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  // simple echo for space
  const delay = ctx.createDelay(1);
  delay.delayTime.value = beat * 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.25;
  const wet = ctx.createGain();
  wet.gain.value = spec.style === "Ambient" || spec.style === "Cinematic" ? 0.35 : 0.15;
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(master);
  master.connect(comp).connect(ctx.destination);

  const note = (
    midi: number,
    t: number,
    len: number,
    type: OscillatorType,
    vol: number,
    pan = 0,
  ) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    o.type = type;
    o.frequency.value = mf(midi);
    p.pan.value = pan;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(p);
    p.connect(master);
    p.connect(delay);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  const noiseBuf = ctx.createBuffer(1, sr, sr);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
  const drum = (t: number, kind: "kick" | "hat" | "snare", vol: number) => {
    if (kind === "kick") {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.2);
    } else {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = kind === "hat" ? "highpass" : "bandpass";
      f.frequency.value = kind === "hat" ? 7000 : 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "hat" ? 0.05 : 0.14));
      s.connect(f).connect(g).connect(master);
      s.start(t);
      s.stop(t + 0.2);
    }
  };

  const leadWave: OscillatorType =
    spec.style === "EDM"
      ? "sawtooth"
      : spec.style === "Arabic Oud Fusion" || spec.style === "Acoustic"
        ? "triangle"
        : "sine";
  const noDrums =
    spec.style === "Ambient" || spec.style === "Piano Ballad" || spec.intensity < 0.15;
  let degree = 4;
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar,
      chord = prog[b % prog.length]!;
    const section = b < 2 ? 0.6 : b > bars - 3 ? 0.7 : 1; // intro / outro dynamics
    const vol = section * (0.5 + spec.intensity * 0.5);
    // pad chords
    for (const c of chord)
      note(root - 12 + c, t0, bar * 1.05, "triangle", 0.07 * vol, (rand() - 0.5) * 0.6);
    // bass
    for (let i = 0; i < 4; i++)
      if (rand() > 0.15) note(root - 24 + chord[0]!, t0 + i * beat, beat * 0.9, "sine", 0.22 * vol);
    // arpeggio (Beatoven texture)
    if (spec.intensity > 0.35)
      for (let i = 0; i < 8; i++) {
        const c = chord[Math.floor(rand() * chord.length)]!;
        note(
          root + 12 + c,
          t0 + (i * beat) / 2,
          beat * 0.45,
          "sine",
          0.045 * vol,
          i % 2 ? 0.4 : -0.4,
        );
      }
    // melody — random walk on scale, rests, phrase shape; vocal-line when song mode
    const steps = spec.style === "EDM" ? 8 : 8;
    for (let i = 0; i < steps; i++) {
      if (rand() < (spec.instrumental ? 0.22 : 0.12)) continue;
      degree = Math.max(0, Math.min(scale.length * 2 - 1, degree + Math.floor(rand() * 5) - 2));
      const midi =
        root + 12 + scale[degree % scale.length]! + 12 * Math.floor(degree / scale.length);
      const len = beat * (rand() < 0.25 ? 1 : 0.5);
      note(midi, t0 + (i * beat) / 2, len, leadWave, 0.16 * vol);
      if (!spec.instrumental) note(midi, t0 + (i * beat) / 2, len, "sine", 0.07 * vol); // guide vocal-line layer
    }
    // drums
    if (!noDrums)
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * beat;
        if (i % 2 === 0 || spec.style === "EDM") drum(t, "kick", 0.5 * vol);
        if (i % 2 === 1) drum(t, "snare", 0.28 * vol);
        drum(t + beat / 2, "hat", 0.1 * vol);
        if (spec.intensity > 0.7) drum(t + beat / 4, "hat", 0.05 * vol);
      }
    if (onProgress && b % 4 === 0) onProgress(Math.min(0.9, (b / bars) * 0.9));
  }
  const buf = await ctx.startRendering();
  onProgress?.(1);
  const chans = [buf.getChannelData(0), buf.getChannelData(1)];
  normalizePeak(
    chans.map((c) => new Float32Array(c)),
    -1,
  );
  const peaks: number[] = [],
    N = 72,
    step = Math.floor(chans[0]!.length / N);
  for (let i = 0; i < N; i++) {
    let m = 0;
    for (let j = 0; j < step; j += 64) m = Math.max(m, Math.abs(chans[0]![i * step + j] ?? 0));
    peaks.push(m);
  }
  return {
    blob: new Blob([encodeWav(chans, sr) as BlobPart], { type: "audio/wav" }),
    peaks,
    durationSec: dur,
  };
}

/** Original lyrics from the user's own memory prompt — template lines, no copyrighted text. */
export function draftLyrics(prompt: string, mood: Mood): string {
  const theme = prompt.trim().replace(/\s+/g, " ").slice(0, 90) || "the days we keep returning to";
  const glow = mood === "Melancholy" || mood === "Nostalgic" ? "fading light" : "morning light";
  return `[Verse 1]\nI still see it clear, ${theme}\nEvery little moment pulling me near\nTime moves on but the feeling stays\nWritten in gold on our yesterdays\n\n[Chorus]\nHold this memory, let it sing\nEvery heartbeat, everything\nIn the ${glow} we found our way\nThis is our song, here to stay\n\n[Verse 2]\nFaces and places I carry inside\nLove is the river, we ride the tide\nIf tomorrow takes us far from here\nThis melody keeps you near\n\n[Chorus]\nHold this memory, let it sing\nEvery heartbeat, everything\nIn the ${glow} we found our way\nThis is our song, here to stay`;
}
export function suggestTitle(prompt: string): string {
  const words = prompt
    .replace(/[^a-zA-Z ]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3);
  if (!words.length) return "Golden Memory";
  const pick = words.slice(0, 3).map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase());
  return pick.join(" ");
}
