import { test } from 'node:test';
import assert from 'node:assert/strict';

import { INLINE_TEXT, readInlineTextPrefs, inlineTextCssVars } from '../src/shared/inline-text.ts';
import { STORAGE_KEYS } from '../src/shared/types.ts';

test('defaults are a little larger than the first version (13.5px / 1.4)', () => {
  const prefs = readInlineTextPrefs({});
  assert.deepEqual(prefs, { fontSize: INLINE_TEXT.fontSize.default, lineHeight: INLINE_TEXT.lineHeight.default });
  assert.ok(prefs.fontSize > 13.5);
  assert.ok(prefs.lineHeight > 1.4);
});

test('saved values are read from their storage keys', () => {
  const prefs = readInlineTextPrefs({ [STORAGE_KEYS.inlineFontSize]: 18, [STORAGE_KEYS.inlineLineHeight]: 1.7 });
  assert.deepEqual(prefs, { fontSize: 18, lineHeight: 1.7 });
});

test('out-of-range values are clamped, garbage falls back to the default', () => {
  assert.equal(readInlineTextPrefs({ [STORAGE_KEYS.inlineFontSize]: 99 }).fontSize, INLINE_TEXT.fontSize.max);
  assert.equal(readInlineTextPrefs({ [STORAGE_KEYS.inlineFontSize]: 2 }).fontSize, INLINE_TEXT.fontSize.min);
  assert.equal(readInlineTextPrefs({ [STORAGE_KEYS.inlineLineHeight]: 'x' }).lineHeight, INLINE_TEXT.lineHeight.default);
  assert.equal(readInlineTextPrefs({ [STORAGE_KEYS.inlineFontSize]: NaN }).fontSize, INLINE_TEXT.fontSize.default);
});

test('prefs become the CSS variables the inline text style reads', () => {
  assert.deepEqual(inlineTextCssVars({ fontSize: 17, lineHeight: 1.6 }), {
    '--wa-tr-inline-size': '17px',
    '--wa-tr-inline-lh': '1.6',
  });
});
