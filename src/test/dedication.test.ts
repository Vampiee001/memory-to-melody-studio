import { describe, expect, it } from 'vitest';
import { readDedication, writeDedication } from '../lib/dedication';
describe('song dedication', () => {
  it('saves recipient and relationship with the story used for songwriting', () => {
    expect(readDedication(writeDedication('Our birthday picnic', 'Mom', 'Mother'))).toEqual({ name: 'Mom', relationship: 'Mother', story: 'Our birthday picnic' });
  });
  it('keeps an ordinary story unchanged when no contact is selected', () => {
    expect(writeDedication('Our beach holiday', '', 'Friend')).toBe('Our beach holiday');
    expect(readDedication('Our beach holiday').story).toBe('Our beach holiday');
  });
});
