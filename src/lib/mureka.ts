// Mureka lyrics-to-song adapter (pure helpers + injectable fetch for tests).
// Server-only use: API key comes from MUREKA_API_KEY env, never the client.
// Docs: POST https://api.mureka.ai/v1/song/generate {lyrics, prompt, gender, model}
//       GET  https://api.mureka.ai/v1/song/query/{task_id}  (poll to succeeded)
// NOTE: Mureka's published lyric languages (2026-12) do not list Arabic yet,
// so Arabic pronunciation must be verified with a real key before claiming
// live Arabic singing. Guide-vocal fallback stays available on any failure.
export type VocalGender = "male" | "female";
export interface ArabicSongInput {
  lyrics: string;
  style: string;
  mood: string;
  gender: VocalGender;
  durationSec: number;
  title?: string;
}
const STYLE_PROMPT: Record<string, string> = {
  Khaleeji:
    "Khaleeji Gulf Arabic song, maqam rast/bayati melody, oud, qanun, darbuka samri rhythm, emotional Arabic singing with clear Arabic pronunciation and melisma",
  "Arabic Pop":
    "modern Arabic pop, maqam hijaz melody, oud pluck, darbuka groove, polished Arabic singing with clear Arabic pronunciation",
  "Arabic Oud Fusion":
    "Arabic oud fusion, maqam hijaz, oud lead, qanun, darbuka, warm Arabic singing with clear Arabic pronunciation and ornamentation",
};
const AR_TAGS: Record<string, string> = {
  "المقطع الأول": "Verse",
  "المقطع الثاني": "Verse",
  "قبل الكورس": "Pre-Chorus",
  الكورس: "Chorus",
  "الكورس الأخير": "Chorus",
  الجسر: "Bridge",
  الخاتمة: "Outro",
};
/** Mureka honours [Verse]/[Chorus]/[Bridge] tags; translate Arabic headers. */
export function normalizeLyricsForMureka(lyrics: string): string {
  return lyrics.replace(/\[([^\]]+)\]/g, (m, tag: string) =>
    AR_TAGS[tag.trim()] ? `[${AR_TAGS[tag.trim()]}]` : m,
  );
}
export function buildMurekaRequest(input: ArabicSongInput, model = "auto") {
  const stylePrompt =
    STYLE_PROMPT[input.style] ??
    `${input.style} song, Arabic singing with clear Arabic pronunciation, oud and darbuka`;
  return {
    lyrics: normalizeLyricsForMureka(input.lyrics).slice(0, 3000),
    prompt:
      `${stylePrompt}. Mood: ${input.mood}. ${input.gender} vocal. Full song about ${input.durationSec} seconds. Original melody only.`.slice(
        0,
        1024,
      ),
    gender: input.gender,
    model,
    n: 1,
  };
}
export interface MurekaSong {
  url: string;
  durationMs?: number | undefined;
}
export interface MurekaTask {
  id: string;
  status: string;
  songs: MurekaSong[];
}
export function parseMurekaTask(json: unknown): MurekaTask {
  const j = (json ?? {}) as Record<string, unknown>;
  const data = (j["data"] ?? j) as Record<string, unknown>;
  const rawSongs = (data["songs"] ?? data["choices"] ?? []) as Record<string, unknown>[];
  const songs = (Array.isArray(rawSongs) ? rawSongs : [])
    .map((s) => ({
      url: String(s["url"] ?? s["audio_url"] ?? s["mp3_url"] ?? ""),
      durationMs: typeof s["duration"] === "number" ? (s["duration"] as number) : undefined,
    }))
    .filter((s) => s.url.startsWith("http"));
  return {
    id: String(data["id"] ?? data["task_id"] ?? ""),
    status: String(data["status"] ?? "unknown"),
    songs,
  };
}
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
export async function generateMurekaSong(
  fetchFn: FetchFn,
  apiKey: string,
  input: ArabicSongInput,
  opts: {
    model?: string;
    pollMs?: number;
    maxPolls?: number;
    sleep?: (ms: number) => Promise<void>;
  } = {},
): Promise<MurekaSong> {
  if (!apiKey) throw new Error("MUREKA_API_KEY is not configured on the server.");
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  const submit = await fetchFn("https://api.mureka.ai/v1/song/generate", {
    method: "POST",
    headers,
    body: JSON.stringify(buildMurekaRequest(input, opts.model)),
  });
  if (!submit.ok) throw new Error(`Mureka rejected the song request (${submit.status}).`);
  let task = parseMurekaTask(await submit.json().catch(() => ({})));
  if (!task.id) throw new Error("Mureka returned no task id.");
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  for (let i = 0; i < (opts.maxPolls ?? 36); i++) {
    if (task.status === "succeeded" && task.songs[0]) return task.songs[0];
    if (task.status === "failed") throw new Error("Mureka generation failed.");
    await sleep(opts.pollMs ?? 5000);
    const res = await fetchFn(
      `https://api.mureka.ai/v1/song/query/${encodeURIComponent(task.id)}`,
      {
        headers,
      },
    );
    if (!res.ok) throw new Error(`Mureka status check failed (${res.status}).`);
    task = parseMurekaTask(await res.json().catch(() => ({})));
  }
  if (task.status === "succeeded" && task.songs[0]) return task.songs[0];
  throw new Error("Mureka generation timed out — try again.");
}
