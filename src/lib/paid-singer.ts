/** Device-only demo credits cannot authorize calls billed to the owner's provider account.
 * Enable only after server-verified credit reservations and settlement are implemented. */
export function paidSingerBillingReady(): boolean {
  return false;
}
