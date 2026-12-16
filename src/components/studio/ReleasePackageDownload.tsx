import { useEffect, useState } from 'react';
import { Download, RefreshCw, FileText, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { Project } from '@/lib/projects';
import type { ReleaseMeta } from '@/lib/release';
import { buildReleasePackage, deliverReleasePackage, packageFilename } from '@/lib/release-package';
import { releaseContents } from '@/lib/release-contents';

export function ReleasePackageDownload({ project, release, ready, onExport }: { project: Project; release: ReleaseMeta; ready: boolean; onExport: () => void }) {
  const [prepared, setPrepared] = useState<{ blob: Blob; signature: string } | null>(null);
  const [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const contents = releaseContents(project, release);
  const signature = JSON.stringify([release, project.title, project.audio_path, project.mastered_path, project.cover_path, project.lyrics, project.music_prompt, project.rights_checklist, project.beat_source, project.beat_rights, project.audio_status, project.mastering_status, project.mastering_engine]);
  const blob = prepared?.signature === signature ? prepared.blob : null;
  useEffect(() => {
    let active = true;
    setPrepared(null); setError('');
    buildReleasePackage(project, release).then(blob => { if (active) setPrepared({ blob, signature }); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [signature, retry]);
  return <div className="space-y-4 border-t border-border pt-4">
    <section aria-labelledby="release-preview-title" className="space-y-4 rounded-2xl border border-gold/30 bg-muted/40 p-4">
      <div className="flex items-start gap-3"><FileText className="mt-1 size-5 shrink-0 text-gold" /><div className="min-w-0"><h3 id="release-preview-title" className="font-display text-xl">Release package preview</h3><p className="mt-1 text-xs text-muted-foreground">Review your files and details before saving. Exporting does not submit your song.</p></div></div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">{[
        ['Track', release.track_title || project.title], ['Artist', release.artist_name || 'Not set'], ['Distributor', release.distributor_name || 'Not chosen'], ['Release date', release.release_date || 'Not set'], ['Language', release.language || 'Not set'], ['Explicit content', release.explicit ? 'Yes' : 'No'], ['Songwriters', release.songwriters || 'Not set'], ['Producers', release.producers || 'Not set'], ['Ownership declared', release.ownership_declared ? 'Yes — review provider terms' : 'Not yet'], ['Audio processing', project.mastering_status === 'ready' && project.mastered_path ? `Mastered by ${project.mastering_engine || 'configured service'}` : 'No mastered file included'],
      ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value}</dd></div>)}</dl>
      <div><h4 className="mb-2 text-sm font-semibold">Files in your ZIP</h4><ul className="space-y-2 text-sm">{[...contents.assets.map(a => a.name), ...Object.keys(contents.texts)].map(name => <li key={name} className="flex items-start gap-2"><Check className={`mt-0.5 size-4 shrink-0 ${blob ? 'text-success' : 'text-muted-foreground'}`} /><span className="min-w-0 break-all">{name}{contents.texts[name] === '' && <span className="text-xs text-muted-foreground"> · empty</span>}</span></li>)}</ul><p role="status" className="mt-2 text-xs text-muted-foreground">{blob ? `Package prepared · ${(blob.size / 1024 / 1024).toFixed(2)} MB` : error ? 'Files could not be prepared. Retry below.' : 'Preparing and verifying available files…'}</p></div>
      {contents.missing.length > 0 && <div className="rounded-xl border border-warning/40 p-3 text-sm"><p className="font-semibold text-warning">Incomplete release</p><ul className="mt-1 list-inside list-disc text-xs text-muted-foreground">{contents.missing.map(item => <li key={item}>{item}</li>)}</ul><p className="mt-2 text-xs">You can download the available files; missing audio or artwork is not invented.</p></div>}
      {Object.entries(contents.texts).map(([name, text]) => <details key={name} className="rounded-xl border border-border p-3"><summary className="cursor-pointer text-sm font-medium">Preview {name}</summary><pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">{text || 'This file is empty. Add content in the Song step.'}</pre></details>)}
    </section>
    <Button variant="gold" className="h-auto min-h-12 w-full whitespace-normal py-3" disabled={!blob} onClick={() => {
      if (!blob) return;
      deliverReleasePackage(blob, packageFilename(release.track_title ?? project.title)).then(exported => { if (exported) onExport(); }).catch(() => toast.error("Couldn't save the package. Please retry."));
    }}><Download />{blob ? ready ? 'Download complete release package' : 'Download available release files' : error ? 'Package unavailable' : 'Preparing release package…'}</Button>
    <p className="text-xs text-muted-foreground">ZIP with the files listed above. On supported phones, choose Save to Files. Check your distributor's audio and artwork requirements before submitting.</p>
    {error && <><p role="alert" className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => setRetry(n => n + 1)}><RefreshCw />Retry package</Button></>}
  </div>;
}
