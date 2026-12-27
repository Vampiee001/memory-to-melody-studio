import { useEffect, useRef, useState } from "react";
import { Copy, Download, MessageCircle, Share2, Instagram, Music2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { inviteLink, loadCredits } from "@/lib/credits";
import {
  drawShareCard,
  shareCaptionAr,
  shareCaptionEn,
  shareCardBlob,
  shareFileName,
  whatsappShareUrl,
  type ShareSong,
} from "@/lib/viral-share";

/** Viral share kit shown under every generated song: 9:16 card + captions. */
export function ViralSharePanel({ song }: { song: ShareSong }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const link = inviteLink(loadCredits().code);
    setUrl(link);
    if (canvasRef.current) drawShareCard(canvasRef.current, song, link);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.title, song.recipient, song.occasion]);

  const captionEn = shareCaptionEn(song, url);
  const captionAr = shareCaptionAr(song, url);

  async function downloadCard() {
    const blob = await shareCardBlob(song, url);
    if (!blob) {
      toast.error("Share card failed in this browser");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = shareFileName(song.title);
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("9:16 share card downloaded — use as Reel / TikTok / Story cover");
  }

  async function webShare() {
    const blob = await shareCardBlob(song, url);
    const file = blob ? new File([blob], shareFileName(song.title), { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: song.title, text: captionEn, files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: song.title, text: captionEn, url });
        return;
      }
      throw new Error("no share");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      await navigator.clipboard.writeText(captionEn);
      toast.success("Caption copied — paste it with your share card");
    }
  }

  async function socialKit(name: string) {
    await navigator.clipboard.writeText(captionEn);
    await downloadCard();
    toast.success(
      `${name}: caption copied + card downloaded — open ${name}, upload card, paste caption`,
    );
  }

  return (
    <div
      className="space-y-3 rounded-2xl border border-gold/40 p-4"
      aria-label={`Share ${song.title}`}
    >
      <p className="flex items-center gap-2 font-medium">
        <Share2 className="size-5 text-gold" /> Share this song — earn credits when friends join
      </p>
      <div className="flex flex-wrap items-start gap-4">
        <canvas
          ref={canvasRef}
          width={1080}
          height={1920}
          className="h-64 w-auto rounded-xl border border-border"
          aria-label="9:16 share card preview"
        />
        <div className="min-w-56 flex-1 space-y-2">
          <pre className="whitespace-pre-wrap rounded-xl bg-muted px-3 py-2 font-sans text-xs">
            {captionEn}
          </pre>
          <p className="text-xs text-muted-foreground">
            Card is 1080×1920 (9:16) — Reel / TikTok / Story ready, with your invite link
            {song.preview ? " · labelled free preview / guide vocal" : ""}.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="gold" size="sm" onClick={() => void webShare()}>
          <Share2 /> Share…
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open(whatsappShareUrl(captionEn), "_blank")}
        >
          <MessageCircle /> WhatsApp
        </Button>
        <Button variant="outline" size="sm" onClick={() => void socialKit("Instagram")}>
          <Instagram /> Instagram kit
        </Button>
        <Button variant="outline" size="sm" onClick={() => void socialKit("TikTok")}>
          <Music2 /> TikTok kit
        </Button>
        <Button variant="outline" size="sm" onClick={() => void downloadCard()}>
          <Download /> Share card PNG
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(captionEn);
            toast.success("English caption copied");
          }}
        >
          <Copy /> Caption EN
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(captionAr);
            toast.success("تم نسخ التعليق العربي — Arabic caption copied");
          }}
        >
          <Copy /> تعليق عربي
        </Button>
      </div>
    </div>
  );
}
