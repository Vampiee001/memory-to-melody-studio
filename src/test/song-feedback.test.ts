import { expect, it } from 'vitest';
import { validateFeedback } from '@/lib/song-feedback';
it('requires a customer rating between 1 and 5', () => {
  for (const rating of [0,6,2.5]) expect(validateFeedback({ rating, issues: [], notes: '' })).not.toBeNull();
  expect(validateFeedback({ rating: 5, issues: ['vocals','mood','lyrics'], notes: 'More warmth' })).toBeNull();
});
it('rejects unsupported feedback choices and oversized notes', () => {
  expect(validateFeedback({ rating: 4, issues: ['unknown'], notes: '' })).not.toBeNull();
  expect(validateFeedback({ rating: 4, issues: [], notes: 'a'.repeat(1001) })).not.toBeNull();
});
