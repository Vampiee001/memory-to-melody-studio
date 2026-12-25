import { expect, it, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({ streamResponse: vi.fn(), generateMusic: vi.fn() }));
vi.mock('@lovable.dev/ai-gateway', () => ({ ...mocks, GatewayError: class extends Error {} }));
import { writers, musicProviders } from '@/lib/providers.server';
beforeEach(() => vi.clearAllMocks());
it('consumes the complete structured songwriting stream', async () => {
  const draft = { title: 'Home', concept: 'Family', experience_summary: 'Dinner', lyrics: '[Chorus] Home', music_prompt: 'Warm guitar' };
  mocks.streamResponse.mockResolvedValue((async function* () { const text=JSON.stringify(draft); yield { type: 'response.output_text.delta', delta: text.slice(0,25) }; yield { type: 'response.output_text.delta', delta: text.slice(25) }; })());
  expect(await writers['lovable-ai'].writeSong({ context: 'Dinner', images: [], mediaSummary: '0 photos', lengthSec: 30, mode: 'all' })).toEqual(draft);
  expect(mocks.streamResponse.mock.calls[0]?.[0].instructions).toContain('avoid a long intro');
});
it('does not turn a provider refusal into successful lyrics', async () => {
  mocks.streamResponse.mockResolvedValue((async function* () { yield { type: 'response.refusal.delta', delta: 'No' }; })());
  await expect(writers['lovable-ai'].writeSong({ context: '', images: [], mediaSummary: '', lengthSec: 30, mode: 'all' })).rejects.toThrow('declined');
});
it('keeps clip and full-song routing and respects instrumental preference', async () => {
  mocks.generateMusic.mockResolvedValue({ arrayBuffer: async () => new Uint8Array([1,2]).buffer });
  await musicProviders['lovable-lyria'].compose({ prompt: 'Guitar', lyrics: 'Never sing this', lengthSec: 30, vocal: 'Instrumental' });
  const clip = mocks.generateMusic.mock.calls[0]?.[0];
  expect(clip.model).toBe('google/lyria-3-clip-preview');
  expect(clip.input[0].content[0].text).not.toContain('Never sing this');
  await musicProviders['lovable-lyria'].compose({ prompt: 'Guitar', lyrics: 'Sing me', lengthSec: 120 });
  const full = mocks.generateMusic.mock.calls[1]?.[0];
  expect(full.model).toBe('google/lyria-3-pro-preview');
  expect(full.input[0].content[0].text).toContain('Sing me');
});
