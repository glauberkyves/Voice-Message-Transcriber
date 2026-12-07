import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stringsFor } from '../src/shared/strings.ts';

test('Portuguese for any pt tag, English for everything else', () => {
  assert.equal(stringsFor('pt-BR').locale, 'pt');
  assert.equal(stringsFor('pt').locale, 'pt');
  assert.equal(stringsFor('PT-pt').locale, 'pt');
  assert.equal(stringsFor('en-US').locale, 'en');
  assert.equal(stringsFor('it').locale, 'en');
  assert.equal(stringsFor(undefined).locale, 'en');
});

test('both tables carry the same keys', () => {
  const en = stringsFor('en');
  const pt = stringsFor('pt-BR');
  assert.deepEqual(Object.keys(pt).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(pt.modelNotes).sort(), Object.keys(en.modelNotes).sort());
});

test('the link under a voice message speaks the browser language', () => {
  assert.equal(stringsFor('pt-BR').transcribeButton, 'Transcrever');
  assert.equal(stringsFor('en').transcribeButton, 'Transcribe');
  assert.equal(stringsFor('pt-BR').inlineTranscribing, 'Transcrevendo…');
});
