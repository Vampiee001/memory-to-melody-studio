export const FEEDBACK_ISSUES = [{ id: 'vocals', label: 'Vocals unclear' }, { id: 'mood', label: 'Wrong mood' }, { id: 'lyrics', label: 'Lyrics need changes' }] as const;
export function validateFeedback(input: { rating: number; issues: string[]; notes: string }) {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return 'Choose a rating from 1 to 5.';
  if (input.issues.some(id => !FEEDBACK_ISSUES.some(i => i.id === id))) return 'Choose a listed improvement.';
  if (input.notes.length > 1000) return 'Keep feedback under 1000 characters.';
  return null;
}
