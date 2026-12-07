import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_MODEL, expectedOnnxFiles, MODEL_CONFIGS, hasCachedWeights } from '../src/shared/types.ts';
import { stringsFor } from '../src/shared/strings.ts';

const S = stringsFor('en');

const base = `https://huggingface.co/${DEFAULT_MODEL}/resolve/main`;
const [encoder] = expectedOnnxFiles(MODEL_CONFIGS[DEFAULT_MODEL])!;

test('a model with its current weights in the cache counts as cached', () => {
  assert.equal(hasCachedWeights([`${base}/config.json`, `${base}/onnx/${encoder}`], DEFAULT_MODEL), true);
});

test('config files alone, or another model, do not count', () => {
  assert.equal(hasCachedWeights([`${base}/config.json`], DEFAULT_MODEL), false);
  assert.equal(hasCachedWeights(['https://huggingface.co/other/whisper/resolve/main/onnx/x.onnx'], DEFAULT_MODEL), false);
});

test('weights of a dtype the model no longer loads do not count', () => {
  assert.equal(hasCachedWeights([`${base}/onnx/encoder_model_obsolete.onnx`], DEFAULT_MODEL), false);
});

test('progress says loading, not downloading, when the model is already on disk', () => {
  // Reloading the extension drops the in-memory model; reading it back from
  // the cache fires the same progress events as a download.
  assert.match(S.modelProgress(40, true), /^Loading Whisper model: 40%/);
  assert.equal(S.modelProgress(40, false), S.downloadingModel(40));
  assert.equal(S.modelProgress(100, true), S.downloadingModel(100));
});
