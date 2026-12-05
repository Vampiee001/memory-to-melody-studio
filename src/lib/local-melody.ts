export function localMelody(seed: string, seconds = 12): Uint8Array {
  const rate = 16000;
  const duration = Number.isFinite(seconds) ? Math.max(1, Math.min(30, seconds)) : 12;
  const count = Math.floor(rate * duration);
  const out = new Uint8Array(44 + count * 2);
  const view = new DataView(out.buffer);
  const tag = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) out[offset + i] = value.charCodeAt(i); };
  tag(0, "RIFF"); view.setUint32(4, out.length - 8, true); tag(8, "WAVE"); tag(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, "data"); view.setUint32(40, count * 2, true);
  let hash = 2166136261;
  for (const c of seed) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
  const scale = [0, 2, 4, 7, 9];
  for (let i = 0; i < count; i++) {
    const t = i / rate, beat = Math.floor(t * 2), phase = t * 2 - beat;
    const note = scale[((hash >>> (beat % 24)) + beat * 3) % scale.length];
    const f = 220 * 2 ** (note / 12);
    const env = Math.min(1, phase * 15, (1 - phase) * 8, (duration - t) * 5);
    const sample = env * (Math.sin(2 * Math.PI * f * t) * 0.28 + Math.sin(2 * Math.PI * f * 2 * t) * 0.07);
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }
  return out;
}
