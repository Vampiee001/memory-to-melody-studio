import { useEffect, useState } from "react";
import { CalendarHeart, Copy, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  exampleForDate,
  trackingRow,
  type DailyExample,
  type TodaysExample,
} from "@/lib/daily-examples";

const POSTED_KEY = "memorymelody-daily-posted-v1";

/** Today's song example from the 14-day no-repeat rotation. */
export function DailyExampleSection({
  onUsePrompt,
}: {
  onUsePrompt?: (example: DailyExample) => void;
}) {
  const [today, setToday] = useState<TodaysExample | null>(null);
  const [posted, setPosted] = useState(false);
  useEffect(() => {
    const t = exampleForDate();
    setToday(t);
    try {
      const log = JSON.parse(localStorage.getItem(POSTED_KEY) ?? "{}") as Record<string, string>;
      setPosted(Boolean(log[t.dateISO]));
    } catch {
      setPosted(false);
    }
  }, []);
  if (!today) return null;
  const ex = today.example;

  function markPosted() {
    try {
      const log = JSON.parse(localStorage.getItem(POSTED_KEY) ?? "{}") as Record<string, string>;
      log[today!.dateISO] = trackingRow(today!, "TikTok/Reels/WhatsApp");
      localStorage.setItem(POSTED_KEY, JSON.stringify(log));
    } catch {
      /* storage unavailable */
    }
    setPosted(true);
    toast.success("Marked posted today — tomorrow brings the next example, no repeat");
  }

  return (
    <section className="surface space-y-3 p-6" aria-label="Today's song example">
      <div className="flex flex-wrap items-center gap-2">
        <CalendarHeart className="size-6 text-gold" />
        <h2 className="text-2xl font-semibold">Today's song example</h2>
        <Badge variant="outline" className="border-gold text-gold">
          Day {ex.day}/14 · cycle {today.cycle} · no-repeat rotation
        </Badge>
        {posted && (
          <Badge variant="secondary">
            <Check className="mr-1 size-3.5" /> Posted today
          </Badge>
        )}
      </div>
      <p className="text-lg font-medium">“{ex.hook}”</p>
      <p className="text-sm text-muted-foreground">
        {ex.occasion} · for {ex.recipient} · {ex.language} · {ex.style} · {ex.mood}
      </p>
      <p
        dir={/[\u0600-\u06FF]/.test(ex.prompt) ? "rtl" : undefined}
        className="rounded-xl bg-muted px-3 py-2 text-sm"
      >
        {ex.prompt}
      </p>
      <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground">
        {ex.captionEn}
      </pre>
      {ex.captionAr && (
        <pre
          dir="rtl"
          className="whitespace-pre-wrap text-right font-sans text-sm text-muted-foreground"
        >
          {ex.captionAr}
        </pre>
      )}
      <div className="flex flex-wrap gap-2">
        {onUsePrompt && (
          <Button variant="gold" size="sm" onClick={() => onUsePrompt(ex)}>
            <Sparkles /> Make today's example
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(ex.captionEn);
            toast.success("Caption copied — ready to post");
          }}
        >
          <Copy /> Copy caption
        </Button>
        {ex.captionAr && (
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(ex.captionAr!);
              toast.success("تم النسخ — Arabic caption copied");
            }}
          >
            <Copy /> تعليق عربي
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(trackingRow(today, "TikTok/Reels/WhatsApp"));
            toast.success("Tracking row copied — paste into daily-song-examples-tracking.md");
          }}
        >
          <Copy /> Tracking row
        </Button>
        {!posted && (
          <Button variant="ghost" size="sm" onClick={markPosted}>
            <Check /> Mark posted
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Post one example a day on TikTok / Reels / WhatsApp with the share card. Free previews use
        the guide vocal — full songs and the Arabic singer are credit features. Pricing unchanged:
        free 3 previews/day, Creator AED 29, Pro AED 79, Gift Song AED 19.
      </p>
    </section>
  );
}
