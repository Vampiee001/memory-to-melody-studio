import { expect, it } from 'vitest';
import { musicDirection } from '@/lib/music-direction';
it('respects instrumental preference and short clips', () => {
  const p = musicDirection({ vocal: 'Instrumental', lengthSec: 30 });
  expect(p).toContain('no sung or spoken vocals');
  expect(p).toContain('avoid a long intro');
  expect(p).not.toContain('Vocal preference:');
});
it('uses the chosen style and language for longer songs without claiming mastering', () => {
  const p = musicDirection({ genre: 'OPM', mood: 'joyful', language: 'Bisaya', vocal: 'Female vocal', lengthSec: 120 });
  for (const value of ['OPM','joyful','Bisaya','Female vocal','120 seconds','not measured mastering guarantees']) expect(p).toContain(value);
  expect(p).not.toContain('For this short clip');
});
