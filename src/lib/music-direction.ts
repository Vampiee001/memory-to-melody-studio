export function musicDirection(input: { genre?: string | null; mood?: string | null; language?: string | null; vocal?: string | null; lengthSec: number }) {
  return `Production direction: respect the customer's ${input.genre || 'chosen'} genre and ${input.mood || 'chosen'} mood. ${input.language ? `Lyrics language: ${input.language}.` : ''}
${input.vocal === 'Instrumental' ? 'Instrumental only: no sung or spoken vocals.' : `Vocal preference: ${input.vocal || 'natural expressive singing'}. Prioritize intelligible diction, natural phrasing and a vocal that sits clearly above the accompaniment.`}
Use a focused arrangement, controlled low end, smooth high frequencies and clear separation between instruments. Avoid distortion, clipping and abrupt endings. These are creative directions, not measured mastering guarantees.
${input.lengthSec <= 30 ? 'For this short clip, start promptly and focus on one memorable hook; avoid a long intro or overcrowded lyrics.' : 'Build a coherent verse-to-chorus emotional arc with a memorable hook and a resolved ending; leave breathing room between lyric lines.'}
Requested length: about ${input.lengthSec} seconds. Do not imitate named artists, identifiable voices or copyrighted melodies.`;
}
