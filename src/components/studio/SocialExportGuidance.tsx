import { useState } from "react";
import { Copy, ExternalLink, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { ReleaseMeta } from "@/lib/release";

const platforms = [
  { name: "YouTube", url: "https://studio.youtube.com/", action: "Open YouTube Studio", steps: "Combine your song and cover or your own photos into an MP4 video in a video editor. Use landscape for a full song, or vertical for a Short. Add your title, artist, credits and description in YouTube Studio.", note: "YouTube does not accept a standalone WAV or MP3 as a video. This package does not include a rendered video. Disclose realistic altered or synthetic content when required; channel monetization and Content ID have separate eligibility rules.", help: "https://support.google.com/youtube/troubleshooter/2888402?hl=en" },
  { name: "TikTok", url: "https://www.tiktok.com/tiktokstudio/upload", action: "Open TikTok upload", steps: "Create a vertical 9:16 video with your own photos or clips and a 15–30 second song hook. Export an MP4, then upload through TikTok Studio or the TikTok app. The snippet length is a creative suggestion, not a platform limit.", note: "This package contains audio and artwork, not an edited TikTok video. Label AI-generated content where required. Posting a video does not deliver your track to TikTok’s music catalog; that normally needs a supported distributor.", help: "https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content" },
  { name: "SoundCloud", url: "https://soundcloud.com/upload", action: "Open SoundCloud upload", steps: "Extract your ZIP and upload the best available original or genuinely mastered audio. Prefer a lossless WAV when available; MP3 is also accepted. Add the cover, track title, artist, genre, description and credits.", note: "Changing an MP3 filename to WAV does not improve quality. Monetization requires an eligible account and rights-cleared content; uploading alone does not guarantee earnings.", help: "https://help.soundcloud.com/hc/en-us/articles/360039171614-Upload-Requirements" },
  { name: "Bandcamp", url: "https://bandcamp.com/artists", action: "Open Bandcamp artist account", steps: "For permitted, non-AI releases, sign in to your artist account and choose Add track or album. Upload lossless WAV, AIFF or FLAC, your artwork, credits and price. MP3 is not accepted as a source upload.", note: "Bandcamp prohibits music generated wholly or substantially by AI. Do not upload a MemoryMelody AI-generated song there. This option is for eligible human-created recordings only; check current policy first.", help: "https://get.bandcamp.help/en/articles/15263124-bandcamp-s-acceptable-use-and-moderation-policy" },
];
export function SocialExportGuidance({ release, title }: { release: ReleaseMeta; title: string }) {
  const [caption, setCaption] = useState(`${release.track_title || title}${release.artist_name ? ` — ${release.artist_name}` : ""}\nA song inspired by my memories.\n${release.songwriters ? `Songwriter credits: ${release.songwriters}\n` : ""}${release.producers ? `Producer credits: ${release.producers}\n` : ""}`);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: release.track_title || title, text: caption });
      else { await navigator.clipboard.writeText(caption); toast.success("Caption copied. Paste it into your preferred app."); }
    } catch (error) { if ((error as Error).name !== "AbortError") toast.error("Sharing is unavailable. Select and copy the caption below."); }
  }
  return <section className="space-y-4 border-t border-border pt-5" aria-labelledby="social-export-title">
    <h3 id="social-export-title" className="text-xl font-semibold">Share beyond Spotify</h3>
    <p className="text-sm text-muted-foreground">Download and extract your release ZIP first. These links open each platform; you review and upload there yourself. No automatic upload or monetization is enabled.</p>
    <div className="space-y-3">
      <Label htmlFor="social-caption">Post caption & credits</Label>
      <Textarea id="social-caption" rows={4} value={caption} onChange={e => setCaption(e.target.value)} />
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={share}><Share2 />Share caption</Button><Button variant="ghost" onClick={() => navigator.clipboard.writeText(caption).then(() => toast.success("Caption copied")).catch(() => toast.error("Please select and copy the caption manually."))}><Copy />Copy caption</Button></div>
    </div>
    {platforms.map(platform => <details key={platform.name} className="border-b border-border pb-4">
      <summary className="cursor-pointer py-2 font-semibold">{platform.name}</summary>
      <div className="space-y-3 pt-2"><p className="text-sm">{platform.steps}</p><p className="text-xs text-muted-foreground">{platform.note}</p><div className="flex flex-wrap gap-2"><Button asChild variant="secondary" className="h-auto min-h-10 whitespace-normal"><a href={platform.url} target="_blank" rel="noopener noreferrer"><ExternalLink />{platform.action}</a></Button><Button asChild variant="link"><a href={platform.help} target="_blank" rel="noopener noreferrer">Official requirements ↗</a></Button></div></div>
    </details>)}
    <p className="text-xs text-muted-foreground">Use only media, beats and recordings you own or have permission to publish. AI rights depend on provider terms. Platform rules, account access and earnings vary.</p>
  </section>;
}
