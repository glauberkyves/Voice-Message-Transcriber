import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createPendingCapture } from '../src/shared/capture.ts';

test('an armed capture is taken once, within its time window', () => {
  const capture = createPendingCapture<string>(15_000);
  capture.arm('msg-1', 1_000);
  assert.equal(capture.take(5_000), 'msg-1');
  assert.equal(capture.take(5_001), null, 'a second take must not reuse the same target');
});

test('a capture that was never claimed expires', () => {
  const capture = createPendingCapture<string>(15_000);
  capture.arm('msg-1', 1_000);
  assert.equal(capture.take(16_001), null);
});

test('arming again replaces the previous target', () => {
  // Clicking a second voice message before the first one's audio arrived
  // must transcribe the second one, not attribute its audio to the first.
  const capture = createPendingCapture<string>(15_000);
  capture.arm('msg-1', 1_000);
  capture.arm('msg-2', 2_000);
  assert.equal(capture.take(3_000), 'msg-2');
});

test('peek reports the armed target without consuming it', () => {
  const capture = createPendingCapture<string>(15_000);
  assert.equal(capture.peek(0), null);
  capture.arm('msg-1', 1_000);
  assert.equal(capture.peek(2_000), 'msg-1');
  assert.equal(capture.take(2_000), 'msg-1');
});
