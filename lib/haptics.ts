export type HapticPattern = number | readonly number[];

export function vibrate(pattern: HapticPattern) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return false;

  try {
    return navigator.vibrate(typeof pattern === "number" ? pattern : [...pattern]);
  } catch {
    return false;
  }
}
