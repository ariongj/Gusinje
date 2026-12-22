/** Data saver, a 2G connection or very little memory: still pictures of the model, and Explore opens on the flat map. */
export function lightweight(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  if (nav.connection?.saveData || nav.connection?.effectiveType?.endsWith("2g")) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 1) return true;
  return window.matchMedia?.("(prefers-reduced-data: reduce)").matches ?? false;
}
