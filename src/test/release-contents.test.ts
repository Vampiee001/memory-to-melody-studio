import { expect, it } from 'vitest';
import { releaseContents } from '@/lib/release-contents';
import type { Project } from '@/lib/projects';
const p = { title: 'My song', audio_path: 'u/p/original.mp3', mastered_path: 'u/p/master.wav', mastering_status: 'failed', mastering_engine: 'vendor', cover_path: null, lyrics: 'A memory', music_prompt: 'Acoustic', audio_status: 'ready', rights_checklist: {}, beat_source: 'none', beat_rights: {} } as Project;
it('never labels a failed mastering asset as mastered release audio', () => {
  const c = releaseContents(p, { artist_name: 'Me', track_title: 'My song' });
  expect(c.assets.map(a => a.name)).toEqual(['original-audio.mp3']);
  expect(c.metadata.mastering).toBe('none');
  expect(c.metadata.submitted).toBe(false);
});
it('includes a genuinely ready master and keeps the original', () => {
  expect(releaseContents({ ...p, mastering_status: 'ready' }, {}).assets.map(a => a.name)).toEqual(['original-audio.mp3','release-audio.wav']);
});
it('metadata and text previews use the exact exported content', () => {
  const c = releaseContents(p, { artist_name: 'Updated artist', track_title: 'Updated title' });
  expect(JSON.parse(c.texts['release.json'] ?? '{}').artist_name).toBe('Updated artist');
  expect(c.texts['release.csv']).toContain('Updated title');
  expect(c.texts['lyrics.txt']).toBe(p.lyrics);
  expect(c.missing).toContain('Cover art (3000×3000 recommended)');
});
