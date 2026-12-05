export async function extractVideoFrames(file: File): Promise<Blob[]> {
  if (!file.type.startsWith("video/") || file.size > 100_000_000) throw new Error("Choose a video under 100 MB.");
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.preload = "auto";
  const wait = (event: string, action: () => void) => new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); video.removeEventListener(event, done); video.removeEventListener("error", fail); };
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error("Video could not be decoded.")); };
    const timer = setTimeout(fail, 10000);
    video.addEventListener(event, done, { once: true }); video.addEventListener("error", fail, { once: true });
    try { action(); } catch { fail(); }
  });
  try {
    await wait("loadeddata", () => { video.src = url; });
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth) throw new Error("Unsupported video.");
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * ratio)); canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas unavailable.");
    const frames: Blob[] = [];
    for (const fraction of [0.15, 0.5, 0.85]) {
      const target = video.duration * fraction;
      if (Math.abs(video.currentTime - target) > 0.001) await wait("seeked", () => { video.currentTime = target; });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.8));
      if (blob) frames.push(blob);
    }
    return frames;
  } finally { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); }
}
