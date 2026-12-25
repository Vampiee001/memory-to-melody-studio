// Server-only provider adapters. Secrets read from process.env inside calls.
// Lovable-independent: direct Gemini / OpenAI keys, Mureka for sung music,
// and a built-in offline songwriter so the app works with NO key at all.
import { musicDirection } from "./music-direction";
import { generateMurekaSong, type ArabicSongInput, type MurekaSong } from "./mureka";
import { z } from "zod/v4";

export class ProviderError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function friendly(status: number, fallback: string) {
  if (status === 402) return "AI provider credits are used up. Add credit to keep generating.";
  if (status === 429) return "The AI service is busy right now. Please wait a minute and try again.";
  if (status === 401) return "The AI provider key isn't configured correctly.";
  return fallback || "The AI provider returned an error.";
}
const b64 = (data: Uint8Array) => { let s=""; for (const b of data) s+=String.fromCharCode(b); return btoa(s); };
const unb64 = (s: string) => { const bin=atob(s); const o=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) o[i]=bin.charCodeAt(i); return o; };

// ---------- Text / vision provider ----------
export interface SongWriterProvider {
  id: string; label: string; supportsImages: boolean; supportsVideo: boolean;
  isConfigured(): boolean; writeSong(input: SongBrief): Promise<SongDraft>;
}
export type SongBrief = {
  context: string; mood?: string | null; genre?: string | null; vocal?: string | null;
  language?: string | null; lengthSec: number; mediaSummary: string;
  images: { data: Uint8Array; mediaType: string }[];
  keep?: { title?: string; concept?: string; experience_summary?: string } | undefined;
  mode: "all" | "lyrics" | "title" | "prompt";
};
export const songSchema = z.object({
  experience_summary: z.string(), title: z.string(), concept: z.string(),
  lyrics: z.string(), music_prompt: z.string(),
});
export type SongDraft = z.infer<typeof songSchema>;

function instructions(b: SongBrief) {
  const keep = b.keep ? `\nKeep these unchanged and return them exactly: ${JSON.stringify(b.keep)}. Only regenerate: ${b.mode}.` : "";
  return `You are a warm, skilled songwriter. Write ORIGINAL lyrics only — never quote or imitate existing songs or real artists.
Base everything strictly on the user's own context and photos. Do not invent claims about videos; you only receive file names.
Return JSON with: experience_summary (2-4 sentences), title (short evocative), concept (2-3 sentences),
lyrics (full lyrics, section headers in square brackets: [Verse 1], [Pre-Chorus], [Chorus], [Verse 2], [Pre-Chorus], [Chorus], [Bridge], [Final Chorus]; shorter for a 30-second clip),
music_prompt (production brief: genre, BPM, key/feel, instrumentation, vocal style, mood arc; no artist names; include: ${musicDirection(b)}).
Memory context: ${b.context || "(none given)"}
Uploaded media: ${b.mediaSummary}
Mood: ${b.mood ?? "any"} Genre: ${b.genre ?? "any"} Vocals: ${b.vocal ?? "any"}
Language of lyrics: ${b.language ?? "English"} Target length: about ${b.lengthSec} seconds.${keep}`;
}

async function writeWithGemini(b: SongBrief, key: string): Promise<SongDraft> {
  const model = process.env["GEMINI_TEXT_MODEL"] ?? "gemini-2.5-flash";
  const parts: unknown[] = [{ text: instructions(b) },
    ...b.images.map((i) => ({ inline_data: { mime_type: i.mediaType, data: b64(i.data) } }))];
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
  });
  if (!res.ok) throw new ProviderError(res.status, friendly(res.status, "Couldn't write the song this time."));
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return songSchema.parse(JSON.parse(text));
}

async function writeWithOpenAI(b: SongBrief, key: string): Promise<SongDraft> {
  const model = process.env["OPENAI_TEXT_MODEL"] ?? "gpt-4o-mini";
  const content: unknown[] = [{ type: "text", text: instructions(b) },
    ...b.images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mediaType};base64,${b64(i.data)}` } }))];
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages: [{ role: "user", content }], response_format: { type: "json_object" } }),
  });
  if (!res.ok) throw new ProviderError(res.status, friendly(res.status, "Couldn't write the song this time."));
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return songSchema.parse(JSON.parse(j.choices?.[0]?.message?.content ?? "{}"));
}

/** Offline songwriter: no key, no cost, never stops. Original template lyrics
 *  built from the user's own context/mood/genre/language. */
export function offlineDraft(b: SongBrief): SongDraft {
  const arabic = /arab/i.test(b.language ?? "") || /[\u0600-\u06FF]/.test(b.context);
  const ctx = (b.context || "a memory worth keeping").trim().slice(0, 240);
  const mood = b.mood ?? "warm"; const genre = b.genre ?? "pop";
  if (arabic) {
    const title = b.keep?.title ?? "ذكرى لا تُنسى";
    const lyrics = `[المقطع الأول]\nفي قلبي ذكرى ما تنسى\n${ctx}\nنورها يبقى معي كل يوم\n\n[الكورس]\nيا ذكرى العمر الجميلة\nأنتِ الحكاية والأغنية\nكل ما مرّ الزمان\nيبقى حبك في قلبي عنوان\n\n[المقطع الثاني]\nضحكتك عندي أمان\nوصوتك يملأ المكان\n\n[الكورس الأخير]\nيا ذكرى العمر الجميلة\nأنتِ الحكاية والأغنية`;
    return { experience_summary: b.keep?.experience_summary ?? ctx, title,
      concept: b.keep?.concept ?? `أغنية ${mood} عن ذكرى عزيزة.`, lyrics,
      music_prompt: `${genre}, Khaleeji/Arabic pop, maqam melody, oud, darbuka, ${mood} mood. ${musicDirection(b)}` };
  }
  const title = b.keep?.title ?? "The Memory We Keep";
  const hook = "This is the memory we keep, playing soft and playing deep";
  const lyrics = `[Verse 1]\n${ctx}\nEvery little moment still shines through\n\n[Pre-Chorus]\nAnd when the days move on too fast\nThis feeling is the one that lasts\n\n[Chorus]\n${hook}\nEvery heartbeat finds its way to you\n${hook}\nAll my favourite roads lead back to you\n\n[Verse 2]\nPictures fade but love stays bright\nYou are my morning, you are my light\n\n[Bridge]\nIf I could sing it one more time\nI'd put your name in every line\n\n[Final Chorus]\n${hook}\nEvery heartbeat finds its way to you`;
  return { experience_summary: b.keep?.experience_summary ?? ctx, title,
    concept: b.keep?.concept ?? `A ${mood} ${genre} song built from your own memory.`, lyrics,
    music_prompt: `${genre}, ${mood} mood, singable hook, clear vocal. ${musicDirection(b)}` };
}

const directWriter: SongWriterProvider = {
  id: "direct-ai",
  label: "Direct AI writer (Gemini/OpenAI key, offline fallback built in)",
  supportsImages: true, supportsVideo: false,
  isConfigured: () => true, // offline fallback always works
  async writeSong(b) {
    const gemini = process.env["GEMINI_API_KEY"]; const openai = process.env["OPENAI_API_KEY"];
    try {
      if (gemini) return await writeWithGemini(b, gemini);
      if (openai) return await writeWithOpenAI(b, openai);
    } catch (e) {
      console.error("AI writer failed, using offline songwriter", e);
      if (e instanceof ProviderError && (e.status === 401 || e.status === 402)) throw e;
    }
    return offlineDraft(b);
  },
};
export const writers = { "direct-ai": directWriter } as const;

// ---------- Music provider (Mureka sung songs; local engine is in /create) ----------
export interface MusicProvider {
  id: string; label: string; isConfigured(): boolean;
  compose(input: { prompt: string; lyrics: string; lengthSec: number; vocal?: string | null }): Promise<ArrayBuffer>;
}
const murekaMusic: MusicProvider = {
  id: "mureka-music", label: "Mureka sung song API (your own key)",
  isConfigured: () => !!process.env["MUREKA_API_KEY"],
  async compose({ prompt, lyrics, lengthSec, vocal }) {
    const key = process.env["MUREKA_API_KEY"];
    if (!key) throw new ProviderError(503, "No sung-music provider configured: add MUREKA_API_KEY on the server, or use the free local song engine in Create.");
    const song = await generateMurekaSong(fetch, key, {
      lyrics: vocal === "Instrumental" ? "[Verse]\nLa la la" : lyrics,
      style: prompt.slice(0, 80), mood: prompt.slice(0, 120),
      gender: /female/i.test(vocal ?? "") ? "female" : "male", durationSec: lengthSec,
    }, { model: process.env["MUREKA_MODEL"] ?? "auto" });
    const res = await fetch(song.url);
    if (!res.ok) throw new ProviderError(502, "Could not download the generated song.");
    return await res.arrayBuffer();
  },
};
export const musicProviders = { "mureka-music": murekaMusic } as const;

// ---------- Distributor adapter ----------
export interface DistributorAdapter {
  id: string;
  label: string;
  isConfigured(): boolean;
  submit(pkg: Record<string, unknown>): Promise<{ reference: string }>;
}

/** Generic REST adapter. Only works if the user has an approved distributor API account
 *  and saved DISTRIBUTOR_API_URL + DISTRIBUTOR_API_KEY in project secrets. */
const genericDistributor: DistributorAdapter = {
  id: "distributor-api",
  label: "Approved distributor API (bring your own account)",
  isConfigured: () => !!process.env["DISTRIBUTOR_API_URL"] && !!process.env["DISTRIBUTOR_API_KEY"],
  async submit(pkg) {
    const url = process.env["DISTRIBUTOR_API_URL"];
    const key = process.env["DISTRIBUTOR_API_KEY"];
    if (!url || !key) throw new ProviderError(503, "No distributor API is configured.");
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(pkg),
    });
    if (!res.ok)
      throw new ProviderError(res.status, `Distributor rejected the submission (${res.status}).`);
    const j = (await res.json().catch(() => ({}))) as { id?: string; reference?: string };
    return { reference: j.reference ?? j.id ?? "submitted" };
  },
};

export const distributors = { "distributor-api": genericDistributor } as const;


// ---------- Beat provider ----------
export interface BeatProvider {
  id: string; label: string; isConfigured(): boolean;
  generate(input: { prompt: string; lengthSec: number }): Promise<ArrayBuffer>;
}
const murekaBeat: BeatProvider = {
  id: "mureka-beat", label: "Mureka instrumental beat (your own key)",
  isConfigured: () => !!process.env["MUREKA_API_KEY"],
  generate: ({ prompt, lengthSec }) => murekaMusic.compose({ prompt: `${prompt}\nBackground beat / instrumental bed.`, lyrics: "", lengthSec, vocal: "Instrumental" }),
};
export const beatProviders = { "mureka-beat": murekaBeat } as const;

// ---------- Cover art provider (direct OpenAI Images) ----------
export interface CoverProvider {
  id: string; label: string; isConfigured(): boolean;
  generate(input: { prompt: string; reference?: { data: Uint8Array; mediaType: string; name: string } | undefined }): Promise<Uint8Array>;
}
const directCover: CoverProvider = {
  id: "direct-image", label: "OpenAI image generation (your own key)",
  isConfigured: () => !!process.env["OPENAI_API_KEY"],
  async generate({ prompt, reference }) {
    const key = process.env["OPENAI_API_KEY"];
    if (!key) throw new ProviderError(503, "Cover art setup needed: add OPENAI_API_KEY on the server, or upload your own cover photo.");
    const model = process.env["OPENAI_IMAGE_MODEL"] ?? "gpt-image-1";
    let res: Response;
    if (reference) {
      const form = new FormData();
      form.set("model", model); form.set("prompt", prompt); form.set("size", "1024x1024");
      form.append("image[]", new File([new Uint8Array(reference.data)], reference.name, { type: reference.mediaType }));
      res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
    } else {
      res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt, size: "1024x1024" }),
      });
    }
    if (!res.ok) throw new ProviderError(res.status, friendly(res.status, "Cover generation failed."));
    const j = (await res.json()) as { data?: { b64_json?: string }[] };
    const b = j.data?.[0]?.b64_json;
    if (!b) throw new ProviderError(502, "The image service returned no picture. Please try again.");
    return unb64(b);
  },
};
export const coverProviders = { "direct-image": directCover } as const;

// ---------- Mastering provider ----------
export interface MasteringProvider {
  id: string;
  label: string;
  isConfigured(): boolean;
  /** Sends a signed URL of the source audio; returns mastered WAV bytes. */
  master(input: { audioUrl: string; fileName: string }): Promise<ArrayBuffer>;
}

/** Generic REST adapter for a mastering service the owner has an account with.
 *  Expects POST {audio_url, output_format:"wav"} -> audio/wav bytes. Adjust to the vendor's API. */
const externalMastering: MasteringProvider = {
  id: "mastering-api",
  label: "External mastering service (bring your own account)",
  isConfigured: () => !!process.env["MASTERING_API_URL"] && !!process.env["MASTERING_API_KEY"],
  async master({ audioUrl, fileName }) {
    const url = process.env["MASTERING_API_URL"];
    const key = process.env["MASTERING_API_KEY"];
    if (!url || !key) throw new ProviderError(503, "No mastering service is configured.");
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ audio_url: audioUrl, file_name: fileName, output_format: "wav" }),
    });
    if (!res.ok)
      throw new ProviderError(res.status, `Mastering service rejected the file (${res.status}).`);
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("audio"))
      throw new ProviderError(502, "Mastering service did not return audio.");
    return await res.arrayBuffer();
  },
};

export const masteringProviders = { "mastering-api": externalMastering } as const;

// ---------- Full Arabic singer (Mureka lyrics-to-song) ----------
// Internal pricing note (research 2026-12-25): trial top-up $10 once;
// lyrics-to-song V9 $0.045/song, V9.5 $0.15/song. Key: MUREKA_API_KEY env only.
// Arabic is not in Mureka's published lyric-language list yet — verify with a
// real key before claiming live Arabic singing; guide vocal is the fallback.
export interface ArabicSingerProvider {
  id: string;
  label: string;
  isConfigured(): boolean;
  sing(input: ArabicSongInput): Promise<MurekaSong>;
}
const murekaArabicSinger: ArabicSingerProvider = {
  id: "mureka-arabic-singer",
  label: "Full Arabic Singer (Mureka API)",
  isConfigured: () => !!process.env["MUREKA_API_KEY"],
  async sing(input) {
    const key = process.env["MUREKA_API_KEY"];
    if (!key)
      throw new ProviderError(
        503,
        "Full Arabic Singer setup needed: add MUREKA_API_KEY on the server. Guide vocal still works.",
      );
    try {
      return await generateMurekaSong(fetch, key, input, {
        model: process.env["MUREKA_MODEL"] ?? "auto",
      });
    } catch (e) {
      throw new ProviderError(
        502,
        e instanceof Error ? e.message : "Arabic singer generation failed.",
      );
    }
  },
};
export const arabicSingerProviders = { "mureka-arabic-singer": murekaArabicSinger } as const;
