// Viral share kit — 9:16 share card + captions for every generated song.
// Honest labelling: free previews use the local guide vocal, never a fake singer.

export const OCCASIONS = [
  "Birthday",
  "Wedding",
  "Anniversary",
  "For Mother",
  "For Father",
  "Baby / Newborn",
  "Ramadan / Eid",
  "Thank You",
  "Love / Valentine",
  "Just Because",
] as const;
export type Occasion = (typeof OCCASIONS)[number];

export interface ShareSong {
  title: string;
  prompt: string;
  style: string;
  mood: string;
  lyrics?: string | undefined;
  recipient?: string | undefined;
  occasion?: string | undefined;
  preview?: boolean | undefined;
  singer?: string | undefined;
  peaks?: number[] | undefined;
  language?: "en" | "ar" | undefined;
}

export const SHARE_HASHTAGS_EN =
  "#MemoryToMelody #GiftSong #AISong #Dubai #UAE #BirthdayGift #WeddingSong #ArabicSong";
export const SHARE_HASHTAGS_AR =
  "#MemoryToMelody #أغنية_هدية #أغنية_عربية #دبي #الإمارات #عيد_ميلاد #أغنية_زفاف";

/** First singable hook line: chorus section if present, else first lyric line. */
export function extractHook(lyrics?: string, fallback = ""): string {
  if (!lyrics?.trim()) return fallback;
  const lines = lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^\[.*\]$/.test(l));
  const chorusAt = lyrics.toLowerCase().indexOf("[chorus]");
  if (chorusAt >= 0) {
    const after = lyrics
      .slice(chorusAt)
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !/^\[.*\]$/.test(l));
    if (after[0]) return after[0].slice(0, 120);
  }
  return (lines[0] ?? fallback).slice(0, 120);
}

export function shareCaptionEn(song: ShareSong, inviteUrl: string): string {
  const forWhom = song.recipient?.trim() ? ` for ${song.recipient.trim()}` : "";
  const occasion = song.occasion ? ` · ${song.occasion}` : "";
  const hook = extractHook(song.lyrics, song.prompt);
  return [
    `🎵 I made a song${forWhom}${occasion}: “${song.title}”`,
    hook ? `“${hook}”` : "",
    `${song.style} · ${song.mood} — turn your memory into a gift song. Free 45s previews, 3/day.`,
    `Make yours 👉 ${inviteUrl}`,
    SHARE_HASHTAGS_EN,
  ]
    .filter(Boolean)
    .join("\n");
}

export function shareCaptionAr(song: ShareSong, inviteUrl: string): string {
  const forWhom = song.recipient?.trim() ? ` لـ${song.recipient.trim()}` : "";
  const hook = extractHook(song.lyrics, song.prompt);
  return [
    `🎵 صنعت أغنية${forWhom}: «${song.title}»`,
    hook ? `«${hook}»` : "",
    `حوّل ذكرياتك إلى أغنية هدية. معاينة مجانية ٤٥ ثانية، ٣ مرات يومياً.`,
    `اصنع أغنيتك 👉 ${inviteUrl}`,
    SHARE_HASHTAGS_AR,
  ]
    .filter(Boolean)
    .join("\n");
}

export function whatsappShareUrl(caption: string): string {
  return `https://wa.me/?text=${encodeURIComponent(caption)}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Draw the 1080×1920 (9:16) video-ready share card.
 * Works as a Reel/TikTok/Story cover frame: title, recipient, occasion,
 * waveform, lyrics hook, branding, invite link with ref code.
 */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  song: ShareSong,
  inviteUrl: string,
): HTMLCanvasElement {
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, "#17102b");
  grad.addColorStop(0.55, "#2b1547");
  grad.addColorStop(1, "#0d0a1a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Gold glow disc
  const glow = ctx.createRadialGradient(540, 560, 60, 540, 560, 520);
  glow.addColorStop(0, "rgba(232,197,106,0.55)");
  glow.addColorStop(1, "rgba(232,197,106,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1200);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8c56a";
  ctx.font = "600 44px system-ui, sans-serif";
  ctx.fillText("♪  MEMORY TO MELODY", 540, 190);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "400 36px system-ui, sans-serif";
  ctx.fillText("Turn your memory into a gift song", 540, 250);

  if (song.occasion) {
    ctx.fillStyle = "#e8c56a";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillText(song.occasion.toUpperCase(), 540, 400);
  }
  if (song.recipient?.trim()) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "400 46px system-ui, sans-serif";
    ctx.fillText(`For ${song.recipient.trim()}`, 540, 470);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 92px system-ui, sans-serif";
  wrap(ctx, song.title, 900)
    .slice(0, 3)
    .forEach((l, i) => ctx.fillText(l, 540, 640 + i * 108));

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "400 40px system-ui, sans-serif";
  ctx.fillText(`${song.style} · ${song.mood}`, 540, 1010);

  // Waveform
  const peaks = song.peaks?.length
    ? song.peaks
    : Array.from({ length: 48 }, (_, i) => 0.3 + 0.55 * Math.abs(Math.sin(i * 1.7)));
  const barW = 880 / peaks.length;
  peaks.forEach((p, i) => {
    const h = Math.max(18, p * 260);
    ctx.fillStyle = i % 4 === 0 ? "#e8c56a" : "rgba(232,197,106,0.55)";
    ctx.beginPath();
    ctx.roundRect(100 + i * barW, 1240 - h / 2, Math.max(6, barW - 6), h, 8);
    ctx.fill();
  });

  const hook = extractHook(song.lyrics, song.prompt);
  if (hook) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "italic 500 48px system-ui, sans-serif";
    wrap(ctx, `“${hook}”`, 880)
      .slice(0, 3)
      .forEach((l, i) => ctx.fillText(l, 540, 1440 + i * 62));
  }

  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = "400 34px system-ui, sans-serif";
  ctx.fillText(
    song.singer ? song.singer : song.preview ? "Free preview · guide vocal" : "Guide vocal",
    540,
    1660,
  );

  ctx.fillStyle = "#e8c56a";
  ctx.font = "700 42px system-ui, sans-serif";
  ctx.fillText("Make yours — free previews 3/day", 540, 1760);
  ctx.fillStyle = "#ffffff";
  ctx.font = "500 36px system-ui, sans-serif";
  wrap(ctx, inviteUrl.replace(/^https?:\/\//, ""), 920)
    .slice(0, 2)
    .forEach((l, i) => ctx.fillText(l, 540, 1830 + i * 46));
  return canvas;
}

export function shareCardBlob(song: ShareSong, inviteUrl: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  drawShareCard(canvas, song, inviteUrl);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export const shareFileName = (title: string) =>
  `${
    title
      .replace(/[^\w\u0600-\u06FF ]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "memory-song"
  }-share.png`;
