/**
 * One-shot, time-boxed slot linking a user action to the audio it triggers.
 *
 * Clicking the transcribe button next to a voice message presses WhatsApp's
 * play button; the audio URL only shows up a moment later, through the
 * interceptor. The slot remembers which message was clicked so that URL can be
 * attributed to it — once, and only shortly after the click, so audio the user
 * plays later is never mistaken for it.
 */
export interface PendingCapture<T> {
  /** Remember `value` as the target of the next capture; replaces any earlier one. */
  arm(value: T, now: number): void;
  /** The armed value if still within its window, without consuming it. */
  peek(now: number): T | null;
  /** The armed value if still within its window, consuming it; otherwise null. */
  take(now: number): T | null;
}

/**
 * @param ttlMs how long after `arm` a capture is still accepted
 * @returns an empty slot
 */
export function createPendingCapture<T>(ttlMs: number): PendingCapture<T> {
  let value: T | null = null;
  let until = 0;
  const peek = (now: number): T | null => (value !== null && now <= until ? value : null);
  return {
    arm(next, now) {
      value = next;
      until = now + ttlMs;
    },
    peek,
    take(now) {
      const current = peek(now);
      value = null;
      return current;
    },
  };
}
