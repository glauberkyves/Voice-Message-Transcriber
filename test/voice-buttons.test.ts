import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { S } from '../src/shared/strings.ts';

import {
  BOX_ATTR,
  BUTTON_ATTR,
  INLINE_ATTR,
  findVoicePlayers,
  ensureTranscribeButtons,
  setButtonState,
  renderInline,
  restoreInline,
  buttonStateFor,
} from '../src/content/voice-buttons.ts';

// Skeleton of a WhatsApp Web voice message without a painted bubble (fallback
// layout): no stable classes, a [data-id] message wrapper, and a flex row
// holding the play button and the progress slider. Labels are localised by
// WhatsApp, so the code must not depend on them.
const voiceMessage = (id: string) => `
  <div role="row"><div data-id="${id}"><div><div class="bubble">
    <div class="player-block">
      <div class="player">
        <div><button aria-label="Reproduzir mensagem de voz"></button></div>
        <div><span></span><div><div role="slider" aria-label="x"></div></div></div>
      </div>
    </div>
  </div></div></div></div>`;

// The real bubble, as measured live (December 2026): the element painting the
// bubble colour has a single child; inside it, the block with the player
// columns and the time, which is absolutely positioned (bottom: 4px) against
// the nearest positioned ancestor — the bubble itself.
const voiceCard = (id: string) => `
  <div role="row"><div data-id="${id}"><div class="bubble-wrap">
    <div class="bubble-bg" style="background-color: rgb(36, 38, 38); position: relative">
      <div class="inner">
        <div class="content">
          <div class="cols">
            <div class="left"><div class="player-block"><div class="player">
              <div><button aria-label="Play"></button></div>
              <div><div role="slider"></div></div>
            </div></div></div>
            <div class="right"><button aria-label="Change playback speed">1.5×</button></div>
          </div>
          <div class="time" style="position: absolute; bottom: 4px">2:40 PM</div>
        </div>
      </div>
    </div>
  </div></div></div>`;

function setup(body: string): Document {
  return new JSDOM(`<!doctype html><body>${body}</body>`).window.document;
}

const chat = (...parts: string[]) => `<div id="main">${parts.join('')}</div>`;
const box = (doc: Document) => doc.querySelector(`[${BOX_ATTR}]`) as HTMLElement;
const button = (doc: Document) => doc.querySelector(`[${BUTTON_ATTR}]`) as HTMLButtonElement;

test('finds each voice message by structure, whatever the UI language', () => {
  const doc = setup(chat(voiceMessage('m1'), '<div role="row"><div data-id="t1"><span>hi</span></div></div>', voiceMessage('m2')));
  const players = findVoicePlayers(doc);
  assert.deepEqual(players.map((p) => p.messageId), ['m1', 'm2']);
  assert.equal(players[0].playButton.getAttribute('aria-label'), 'Reproduzir mensagem de voz');
  assert.ok(players[0].row.classList.contains('player'));
});

test('ignores sliders outside the open chat or outside a message', () => {
  const doc = setup(`${voiceMessage('fora')}${chat('<div><button></button><div role="slider"></div></div>')}`);
  assert.deepEqual(findVoicePlayers(doc), []);
});

test('the play button found is the player one, not the speed button', () => {
  const doc = setup(chat(voiceCard('m1')));
  assert.equal(findVoicePlayers(doc)[0].playButton.getAttribute('aria-label'), 'Play');
});

test('adds exactly one footer per voice message, even when called again', () => {
  const doc = setup(chat(voiceCard('m1'), voiceCard('m2')));
  ensureTranscribeButtons(doc, () => {});
  ensureTranscribeButtons(doc, () => {});
  assert.equal(doc.querySelectorAll(`[${BOX_ATTR}]`).length, 2);
  assert.equal(doc.querySelectorAll(`[${BUTTON_ATTR}]`).length, 2);
});

test('the footer is just the icon and the "Transcrever" link, no idle note', () => {
  const doc = setup(chat(voiceCard('m1')));
  ensureTranscribeButtons(doc, () => {});
  assert.equal(button(doc).type, 'button');
  assert.equal(button(doc).textContent, S.transcribeButton);
  assert.match(box(doc).textContent!.replace(/\s+/g, ' ').trim(), new RegExp(`^${S.transcribeButton}$`));
  assert.ok(box(doc).querySelector('svg'), 'leading icon, like the native (i)');
});

test('the footer lives inside the bubble, last, and the time stays with the player', () => {
  // WhatsApp pins the time to the bubble's bottom; the bubble's inner block is
  // made the time's anchor so the footer below it doesn't push the time down.
  const doc = setup(chat(voiceCard('m1')));
  ensureTranscribeButtons(doc, () => {});
  const bubble = doc.querySelector('.bubble-bg')!;
  assert.equal(box(doc).parentElement, bubble);
  assert.equal(box(doc).previousElementSibling?.classList.contains('inner'), true);
  assert.equal((doc.querySelector('.inner') as HTMLElement).style.position, 'relative');
  assert.equal(doc.querySelector('.inner')!.contains(doc.querySelector('.time')), true);
  assert.equal(doc.querySelector('.left')!.children.length, 1, 'the player column is left untouched');
});

test('without a painted bubble, the footer goes right below the player block', () => {
  const doc = setup(chat(voiceMessage('m1')));
  ensureTranscribeButtons(doc, () => {});
  assert.equal(box(doc).previousElementSibling?.classList.contains('player-block'), true);
});

test('clicking "Transcrever" hands over that message and stays out of WhatsApp', () => {
  const doc = setup(chat(voiceCard('m1'), voiceCard('m2')));
  const clicked: string[] = [];
  let reachedRow = false;
  doc.querySelector('[data-id="m2"]')!.addEventListener('click', () => { reachedRow = true; });
  ensureTranscribeButtons(doc, (player) => clicked.push(player.messageId));
  (doc.querySelectorAll(`[${BUTTON_ATTR}]`)[1] as HTMLButtonElement).click();
  assert.deepEqual(clicked, ['m2']);
  assert.equal(reachedRow, false, 'the click must not bubble into the message (opens menus in WhatsApp)');
});

test('the footer state follows the transcription', () => {
  const doc = setup(chat(voiceCard('m1')));
  ensureTranscribeButtons(doc, () => {});
  setButtonState(doc, 'm1', 'busy');
  assert.equal(box(doc).dataset.state, 'busy');
  assert.equal(button(doc).getAttribute('aria-busy'), 'true');
  setButtonState(doc, 'm1', 'error');
  assert.equal(box(doc).dataset.state, 'error');
  assert.equal(button(doc).textContent, S.transcribeRetry);
  setButtonState(doc, 'm1', 'idle');
  assert.equal(button(doc).textContent, S.transcribeButton);
});

test('progress and errors show on the footer line, before the link', () => {
  const doc = setup(chat(voiceCard('m1')));
  ensureTranscribeButtons(doc, () => {});
  renderInline(doc, 'm1', { text: 'Transcrevendo…', kind: 'status' });
  const inline = doc.querySelectorAll(`[${INLINE_ATTR}]`);
  assert.equal(inline.length, 1);
  assert.equal(inline[0].textContent, 'Transcrevendo…');
  assert.equal(inline[0].parentElement?.contains(button(doc)), true, 'same line as the link');
  assert.equal(inline[0].nextElementSibling, button(doc));
});

test('the transcript shows as the bubble text, below the footer line, as plain text', () => {
  const doc = setup(chat(voiceCard('m1')));
  ensureTranscribeButtons(doc, () => {});
  renderInline(doc, 'm1', { text: 'Transcrevendo…', kind: 'status' });
  renderInline(doc, 'm1', { text: '<img src=x onerror=alert(1)> olá', kind: 'text' });
  const inline = doc.querySelectorAll(`[${INLINE_ATTR}]`);
  assert.equal(inline.length, 1, 'the same element moves, no leftovers');
  assert.equal(inline[0].textContent, '<img src=x onerror=alert(1)> olá');
  assert.equal(inline[0].querySelector('img'), null, 'transcripts are never parsed as HTML (OWASP A03)');
  assert.equal(inline[0].parentElement, box(doc), 'a paragraph of its own, not squeezed into the footer line');
  assert.equal((inline[0] as HTMLElement).dataset.kind, 'text');
});

test('a message that is not on screen is simply skipped', () => {
  const doc = setup(chat(voiceCard('m1')));
  assert.doesNotThrow(() => renderInline(doc, 'gone', { text: 'x', kind: 'text' }));
  assert.doesNotThrow(() => setButtonState(doc, 'gone', 'busy'));
});

test('transcripts come back when WhatsApp re-renders the message', () => {
  // WhatsApp virtualises the chat: scrolling away and back rebuilds the row,
  // dropping anything the extension had added to it.
  const doc = setup(chat(voiceCard('m1')));
  const saved = new Map([['m1', { text: 'olá', kind: 'text' as const }]]);
  ensureTranscribeButtons(doc, () => {});
  renderInline(doc, 'm1', saved.get('m1')!);
  doc.getElementById('main')!.innerHTML = voiceCard('m1');
  ensureTranscribeButtons(doc, () => {});
  restoreInline(doc, saved);
  assert.equal(doc.querySelector(`[${INLINE_ATTR}]`)?.textContent, 'olá');
});

test('each kind of inline entry maps to a footer state', () => {
  assert.equal(buttonStateFor('status'), 'busy');
  assert.equal(buttonStateFor('text'), 'done');
  assert.equal(buttonStateFor('error'), 'error');
});
