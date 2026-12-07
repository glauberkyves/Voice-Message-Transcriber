// Size and spacing of the transcript shown under each WhatsApp voice message,
// set from the settings panel and applied as CSS variables on the page.

import { STORAGE_KEYS } from './types.ts';

/** Allowed range, step and default for each setting (also drives the sliders). */
export const INLINE_TEXT = {
  fontSize: { min: 12, max: 22, step: 1, default: 15 },
  lineHeight: { min: 1.2, max: 2, step: 0.05, default: 1.5 },
} as const;

export interface InlineTextPrefs {
  /** px */
  fontSize: number;
  /** unitless multiplier */
  lineHeight: number;
}

function clampOr(value: unknown, range: { min: number; max: number; default: number }): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return range.default;
  return Math.min(range.max, Math.max(range.min, value));
}

/**
 * Reads the prefs out of a chrome.storage.local result.
 * @param stored result of `chrome.storage.local.get(...)`
 * @returns prefs clamped to INLINE_TEXT, with defaults for missing/invalid values
 */
export function readInlineTextPrefs(stored: Record<string, unknown>): InlineTextPrefs {
  return {
    fontSize: clampOr(stored[STORAGE_KEYS.inlineFontSize], INLINE_TEXT.fontSize),
    lineHeight: clampOr(stored[STORAGE_KEYS.inlineLineHeight], INLINE_TEXT.lineHeight),
  };
}

/**
 * @param prefs validated prefs
 * @returns CSS custom properties read by the [data-wa-tr-inline] rule
 */
export function inlineTextCssVars(prefs: InlineTextPrefs): Record<string, string> {
  return {
    '--wa-tr-inline-size': `${prefs.fontSize}px`,
    '--wa-tr-inline-lh': String(prefs.lineHeight),
  };
}
