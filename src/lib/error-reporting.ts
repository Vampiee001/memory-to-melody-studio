export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  console.error("[MemoryMelody]", error, context);
}
