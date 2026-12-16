import type { Project } from './projects';
import { checklistForProject, releaseToCSV, type ReleaseMeta } from './release';

/** One manifest drives the ZIP and preview; never advertise files we did not include. */
export function releaseContents(p: Project, r: ReleaseMeta) {
  const assets: { bucket: string; path: string; name: string }[] = [];
  const add = (bucket: string, path: string | null, label: string) => {
    if (path) assets.push({ bucket, path, name: `${label}.${path.split('.').pop()?.toLowerCase() || 'bin'}` });
  };
  add('audio', p.audio_path, 'original-audio');
  if (p.mastering_status === 'ready') add('audio', p.mastered_path, 'release-audio');
  add('covers', p.cover_path, 'cover');
  const checklist = checklistForProject(p, r);
  const missing = checklist.filter(i => !i.done).map(i => i.label);
  const metadata = { ...r, ai_generated: true, generated_with: 'MemoryMelody', beat_source: p.beat_source, beat_rights: p.beat_rights, mastering: p.mastering_status === 'ready' && p.mastered_path ? p.mastering_engine : 'none', assets: assets.map(a => a.name), checklist, missing_items: missing, submitted: false };
  const texts: Record<string, string> = {
    'release.json': JSON.stringify(metadata, null, 2),
    'release.csv': releaseToCSV(r),
    'lyrics.txt': p.lyrics ?? '',
    'music-prompt.txt': p.music_prompt ?? '',
    'README.txt': `MemoryMelody release package\nArtist: ${r.artist_name ?? 'Not set'}\nDistributor: ${r.distributor_name ?? 'Not chosen'}\n${missing.length ? `Incomplete checklist: ${missing.join(', ')}` : 'Checklist complete'}\nExport is not submission. Upload these files to your chosen distributor and review rights, AI-content acceptance, audio and artwork specifications. Your distributor delivers to Spotify and other supported stores. No platform income is guaranteed.\nAI rights depend on provider terms; verify ownership and permissions.\n`,
  };
  return { assets, texts, metadata, missing };
}
