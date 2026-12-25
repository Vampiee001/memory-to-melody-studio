// Plain browser storage for the Supabase session (no preview broker).
export function brokeredPreviewStorage() {
  if (typeof window === "undefined") return undefined;
  try {
    const probe = "__mm_storage_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return undefined;
  }
}
