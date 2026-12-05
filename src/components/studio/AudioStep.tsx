import { localMelody } from "@/lib/local-melody";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Music2, AlertTriangle, Settings } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Project } from "@/lib/projects";
import { generateAudio, getIntegrationStatus, recoverInterruptedAudio } from "@/lib/songs.functions";
import { downloadText, RIGHTS_ITEMS } from "@/lib/release";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Wave } from "@/components/Brand";
import { useProjectUpdate, useRefreshProject } from "./useProjectUpdate";
import { BeatPanel } from "./BeatPanel";
import { MasteringPanel } from "./MasteringPanel";

export function AudioStep({ project: p, onNext }: { project: Project; onNext: () => void }) {
  const status = useServerFn(getIntegrationStatus);
  const gen = useServerFn(generateAudio);
  const recover = useServerFn(recoverInterruptedAudio);
  const [recovering, setRecovering] = useState(false);
  const [confirmRecovery, setConfirmRecovery] = useState(false);
  const refresh = useRefreshProject(p.id);
  const update = useProjectUpdate(p.id);
  const { data: integ, isLoading } = useQuery({ queryKey: ["integrations"], queryFn: () => status() });
  const [localDuration, setLocalDuration] = useState(12);
  const [localStyle, setLocalStyle] = useState("warm");
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState(false);
  const [urlVersion, setUrlVersion] = useState(0);
  const rights = (p.rights_checklist ?? {}) as Record<string, boolean>;
  const music = integ?.music[0];

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setPlaybackError(false);
    if (p.audio_path) {
      supabase.storage.from("audio").createSignedUrl(p.audio_path, 3600).then(({ data, error }) => { if (alive) { setUrl(data?.signedUrl ?? null); setPlaybackError(!!error || !data?.signedUrl); } }).catch(() => { if (alive) setPlaybackError(true); });
    }
    return () => { alive = false; };
  }, [p.audio_path, p.audio_status, urlVersion]);

  async function downloadAudio() {
    if (!p.audio_path) return;
    try {
      const { data, error } = await supabase.storage.from("audio").download(p.audio_path);
      if (error || !data) throw new Error("Download unavailable");
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement("a");
      const extension = p.audio_path.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "mp3";
      link.href = objectUrl;
      link.download = (p.title.replace(/[^\p{L}\p{N} _-]/gu, "_").slice(0, 100) || "song") + "." + extension;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    } catch { toast.error("Could not download audio. Please try again."); }
  }

  async function compose() {
    setBusy(true);
    try {
      const r = await gen({ data: { projectId: p.id } });
      if (!r.ok) toast.error(r.error); else toast.success("Your song is ready to play");
    } catch { toast.error("Audio generation failed."); }
    finally { setBusy(false); refresh(); }
  }

  const uploadedBeat = p.beat_source === "uploaded" && p.beat_status === "ready";
  const useBeatAsAudio = () =>
    update.mutate({ audio_path: p.beat_path, audio_status: "ready", audio_error: null, mastering_status: "none", mastered_path: null },
      { onSuccess: () => toast.success("Your beat is now the song audio (no vocals added)") });

  const exportBrief = () =>
    downloadText(`${p.title}-music-brief.txt`, `${p.title}\n\n[Music prompt]\n${p.music_prompt ?? ""}\n\n[Lyrics]\n${p.lyrics ?? ""}`);

  const composing = busy || p.audio_status === "composing";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className="surface min-w-0 space-y-5 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold">Audio</h2>
        {isLoading ? <p className="text-sm text-muted-foreground">Checking music provider…</p> : !music?.configured ? (
          <div className="rounded-2xl border border-warning/50 bg-warning/10 p-4 text-sm">
            <AlertTriangle className="mb-2 size-5 text-warning" />
            <p className="font-semibold">No music-generation provider is set up.</p>
            <p className="mt-1 text-muted-foreground">You can still export your lyrics and music prompt to use in any music tool.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={exportBrief}><Download /> Export lyrics + prompt</Button>
              <Button size="sm" variant="ghost" asChild><Link to="/settings"><Settings /> Settings</Link></Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Provider: <strong className="text-foreground">{music.label}</strong>. {p.length_sec && p.length_sec > 30 ? "Full-length tracks can take a couple of minutes." : "Clips take about 30–60 seconds."}</p>
        )}

        {playbackError && <div role="alert" className="space-y-2 text-sm"><p>Audio preview unavailable. Try refreshing the link or downloading the saved file.</p><Button variant="outline" onClick={() => setUrlVersion(v => v + 1)}>Refresh audio link</Button></div>}
        {playbackError && p.audio_path && <Button variant="outline" onClick={downloadAudio}>Download saved audio</Button>}
        {composing ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-muted p-10 text-center" aria-live="polite">
            <Wave bars={16} className="h-12" />
            <p className="font-display text-lg">Composing your song…</p>
            <p className="text-xs text-muted-foreground">Generation may still be running on the server. Refresh its status before attempting another request.</p>
            <Button variant="outline" onClick={() => refresh()}>Refresh generation status</Button>
            {p.audio_path && <Button variant="outline" onClick={downloadAudio}>Download previous audio</Button>}
            {!busy && <div className="space-y-2 text-sm"><label className="flex gap-2 items-start"><Checkbox checked={confirmRecovery} onCheckedChange={v => setConfirmRecovery(v === true)} />I understand recovery does not cancel provider charges or automatically retry.</label><Button variant="outline" disabled={!confirmRecovery || recovering} onClick={async () => { setRecovering(true); try { const result = await recover({ data: { projectId: p.id, confirmed: true } }); if (result.ok) { toast.success("Interrupted request recovered"); setConfirmRecovery(false); } else toast.error(result.error); } catch { toast.error("Recovery unavailable"); } finally { setRecovering(false); refresh(); } }}>Recover interrupted request (after 30 minutes)</Button></div>}
          </div>
        ) : p.audio_status === "ready" && url ? (
          <div className="space-y-3 rounded-3xl bg-muted p-5">
            <div className="flex items-center gap-3"><Music2 className="text-gold" /><span className="font-semibold">{p.title}</span></div>
            <audio controls preload="metadata" onError={() => setPlaybackError(true)} src={url} className="w-full max-w-full" aria-label={`Play ${p.title}`} />
            <p className="text-xs text-muted-foreground">{p.audio_path === p.beat_path ? "Source: your uploaded beat" : "Source: AI-generated (original preview file, kept unchanged)"}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={downloadAudio}><Download /> Download original</Button>
              {!uploadedBeat && <Button variant="ghost" size="sm" onClick={compose} disabled={!music?.configured}>Generate a new take</Button>}
            </div>
          </div>
        ) : (
          <>
            {p.audio_status === "failed" && <p role="alert" className="rounded-2xl bg-destructive/15 p-3 text-sm text-destructive">{p.audio_error}</p>}
            {uploadedBeat ? (
              <div className="space-y-2 rounded-2xl bg-muted p-4 text-sm">
                <p>The music provider can't sing over an uploaded beat. You can release your beat as the song audio (instrumental, or with vocals you recorded into it).</p>
                <Button variant="hero" onClick={useBeatAsAudio}><Music2 /> Use my beat as the song audio</Button>
              </div>
            ) : (
              <Button variant="hero" size="lg" onClick={compose} disabled={!music?.configured || !p.lyrics}>
                <Music2 /> Generate audio
              </Button>
            )}
            {!p.lyrics && <p className="text-xs text-muted-foreground">Write lyrics in step 2 first.</p>}
          </>
        )}
        <Button variant="outline" className="w-full sm:w-auto whitespace-normal h-auto min-h-10" onClick={exportBrief}><Download /> Export lyrics + music prompt</Button>
        <div className="space-y-3 rounded-2xl border p-4">
          <h3 className="font-semibold">Free local instrumental sketch</h3>
          <p className="text-sm text-muted-foreground">Create a simple original synthesized melody on this device. No AI credits, vocals or external upload.</p>
          <label className="block text-sm">Duration: {localDuration} seconds<input className="block w-full" type="range" min={5} max={30} value={localDuration} onChange={e => setLocalDuration(Number(e.target.value))} /></label>
          <label className="block text-sm">Melody variation<select className="block w-full rounded border bg-background p-2" value={localStyle} onChange={e => setLocalStyle(e.target.value)}><option value="warm">Variation A</option><option value="bright">Variation B</option><option value="gentle">Variation C</option></select></label>
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setLocalUrl(URL.createObjectURL(new Blob([new Uint8Array(localMelody(p.title + (p.mood ?? "") + localStyle, localDuration))], { type: "audio/wav" })))}>Create local melody</Button>
          {localUrl && <><audio controls className="w-full" src={localUrl} aria-label="Local instrumental sketch" /><a className="underline text-sm" href={localUrl} download="local-melody.wav">Download WAV sketch</a></>}
        </div>
        <BeatPanel project={p} beatConfigured={!!integ?.beats[0]?.configured} />
        <MasteringPanel project={p} serviceConfigured={!!integ?.mastering[0]?.configured} />
      </section>

      <section className="surface min-w-0 space-y-4 p-4 sm:p-6" aria-labelledby="rights">
        <h2 id="rights" className="text-xl font-semibold">Rights & licensing checklist</h2>
        <p className="text-xs text-muted-foreground">Complete this before releasing. Rights to AI-generated audio depend on the provider's terms.</p>
        {RIGHTS_ITEMS.map((it) => (
          <label key={it.key} className="flex items-start gap-3 text-sm">
            <Checkbox className="mt-0.5" checked={!!rights[it.key]} onCheckedChange={(v) => update.mutate({ rights_checklist: { ...rights, [it.key]: !!v } })} />
            <span>{it.label}</span>
          </label>
        ))}
        <Button variant="hero" className="w-full" onClick={() => { update.mutate({ stage: "release" }); onNext(); }}>Prepare release →</Button>
      </section>
    </div>
  );
}
