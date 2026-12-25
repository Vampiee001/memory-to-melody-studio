import { expect, it } from 'vitest';
import { paidSingerBillingReady } from '@/lib/paid-singer';
it('keeps paid external singing disabled until server-verified credit billing exists', () => {
  expect(paidSingerBillingReady()).toBe(false);
});
