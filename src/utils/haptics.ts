/**
 * Triggers a subtle tactile vibration when supported by the device browser.
 */
export function triggerHaptic(durationMs = 15): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore unsupported or blocked vibration calls (e.g. iOS Safari).
  }
}
