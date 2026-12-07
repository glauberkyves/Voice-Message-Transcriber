// Transcript footer on each WhatsApp Web voice message, styled like WhatsApp's
// own transcript line: an icon and a green "Transcrever" link. While it runs the
// link gives way to a short grey "Transcrevendo…" (or an error next to "Tentar
// de novo"), and the finished transcript becomes the bubble's text below it.
//
// WhatsApp ships no stable class names and localises every aria-label, so the
// player is found by structure (mapped from the live DOM, December 2026): inside
// the open chat (#main), a message wrapper carries [data-id], and its voice
// player is a flex row holding the play button and a [role="slider"].
//
// The footer goes inside the bubble (the ancestor painting the bubble colour),
// as its last child. The message time is absolutely positioned against the
// bubble, so the bubble's inner block is made `position: relative`: the time
// then anchors to that block and stays next to the player, above the footer.
// Without a painted bubble, the footer falls back to right below the player.
//
// Every function takes the document/root explicitly so it can be tested
// against jsdom without touching globals.

import { S } from '../shared/strings.ts';

export const BOX_ATTR = 'data-wa-tr-box';
export const BUTTON_ATTR = 'data-wa-tr-button';
export const INLINE_ATTR = 'data-wa-tr-inline';
const LINE_ATTR = 'data-wa-tr-line';

/** A voice message currently rendered in the chat. */
export interface VoicePlayer {
  /** WhatsApp's message id ([data-id]). Contains the contact's JID: never log it. */
  messageId: string;
  /** Flex row with the play button and the slider. */
  row: HTMLElement;
  /** WhatsApp's own play/pause button. */
  playButton: HTMLButtonElement;
}

export type ButtonState = 'idle' | 'busy' | 'done' | 'error';

/** What is shown on a voice message's footer. */
export interface InlineEntry {
  text: string;
  /** `status` = progress note, `text` = transcript, `error` = failure message. */
  kind: 'status' | 'text' | 'error';
}

// Waveform in a circle, outlined like WhatsApp's own (i) icon.
const ICON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
  ' stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/>' +
  '<path d="M8 10.5v3M10.7 8.5v7M13.3 9.5v5M16 11v2"/></svg>';

/**
 * Lists the voice messages rendered in the open chat.
 * @param root document (or any node containing #main)
 * @returns one entry per voice message, in DOM order
 */
export function findVoicePlayers(root: ParentNode): VoicePlayer[] {
  const players: VoicePlayer[] = [];
  for (const slider of root.querySelectorAll<HTMLElement>('#main [data-id] [role="slider"]')) {
    const message = slider.closest<HTMLElement>('[data-id]');
    const row = playerRow(slider, message);
    const playButton = row?.querySelector<HTMLButtonElement>('button');
    const messageId = message?.getAttribute('data-id');
    if (row && playButton && messageId) players.push({ messageId, row, playButton });
  }
  return players;
}

/**
 * The closest ancestor of the slider that also holds a button (the play
 * button), without leaving the message.
 */
function playerRow(slider: HTMLElement, message: HTMLElement | null): HTMLElement | null {
  let el = slider.parentElement;
  while (el && el !== message) {
    if (el.querySelector('button')) return el;
    el = el.parentElement;
  }
  return null;
}

/** The bubble: closest ancestor of the player, inside the message, that paints a background. */
function bubbleOf(player: VoicePlayer): HTMLElement | null {
  const message = player.row.closest('[data-id]');
  const view = player.row.ownerDocument.defaultView;
  let el = player.row.parentElement;
  while (el && el !== message && view) {
    const bg = view.getComputedStyle(el).backgroundColor;
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return el;
    el = el.parentElement;
  }
  return null;
}

/** The footer already on this player, if any. */
function existingBox(player: VoicePlayer): HTMLElement | null {
  const bubble = bubbleOf(player);
  if (bubble) return bubble.querySelector<HTMLElement>(`:scope > [${BOX_ATTR}]`);
  const next = player.row.parentElement?.nextElementSibling;
  return next?.hasAttribute(BOX_ATTR) ? (next as HTMLElement) : null;
}

/**
 * Creates the footer: icon and the "Transcrever" link on one line, then puts it in the bubble (or below the player as a fallback).
 * @returns null when the player has no wrapping block (unexpected layout)
 */
function createBox(player: VoicePlayer, onClick: (player: VoicePlayer) => void): HTMLElement | null {
  const doc = player.row.ownerDocument;
  const bubble = bubbleOf(player);
  const fallbackAnchor = player.row.parentElement;
  if (!bubble && !fallbackAnchor) return null;

  const box = doc.createElement('div');
  box.setAttribute(BOX_ATTR, '');
  box.dataset.state = 'idle';
  const line = doc.createElement('div');
  line.setAttribute(LINE_ATTR, '');
  line.innerHTML = ICON_SVG; // static markup, no user data
  const button = doc.createElement('button');
  button.type = 'button';
  button.setAttribute(BUTTON_ATTR, '');
  button.title = S.tipTranscribeVoice;
  button.textContent = S.transcribeButton;
  button.addEventListener('click', (e) => {
    // The message row reacts to clicks (selection, context menus).
    e.stopPropagation();
    e.preventDefault();
    onClick(player);
  });
  line.append(button);
  box.append(line);

  if (bubble) {
    pinTimeAbovePlayer(bubble);
    box.dataset.inBubble = '';
    bubble.append(box);
  } else {
    fallbackAnchor!.after(box);
  }
  return box;
}

/**
 * Makes the bubble's inner block the containing block of WhatsApp's absolutely
 * positioned time, so the time keeps its place next to the player instead of
 * following the bubble's new bottom edge.
 */
function pinTimeAbovePlayer(bubble: HTMLElement): void {
  const inner = [...bubble.children].find((c) => !c.hasAttribute(BOX_ATTR)) as HTMLElement | undefined;
  const view = bubble.ownerDocument.defaultView;
  if (inner && view && view.getComputedStyle(inner).position === 'static') {
    inner.style.position = 'relative';
  }
}

/**
 * Adds the footer to every voice message that lacks one.
 * Idempotent: meant to run on every DOM mutation.
 * @param root document
 * @param onClick receives the player whose "Transcrever" was clicked
 */
export function ensureTranscribeButtons(root: ParentNode, onClick: (player: VoicePlayer) => void): void {
  for (const player of findVoicePlayers(root)) {
    if (!existingBox(player)) createBox(player, onClick);
  }
}

function boxOf(root: ParentNode, messageId: string): HTMLElement | null {
  const player = findVoicePlayers(root).find((p) => p.messageId === messageId);
  return player ? existingBox(player) : null;
}

/**
 * Updates the footer state of one message, if it is on screen.
 * @param root document
 * @param messageId WhatsApp message id
 * @param state idle/busy/done/error — drives what the CSS shows
 */
export function setButtonState(root: ParentNode, messageId: string, state: ButtonState): void {
  const box = boxOf(root, messageId);
  const button = box?.querySelector<HTMLButtonElement>(`[${BUTTON_ATTR}]`);
  if (!box || !button) return;
  box.dataset.state = state;
  button.setAttribute('aria-busy', String(state === 'busy'));
  button.textContent = state === 'error' ? S.transcribeRetry : S.transcribeButton;
}

/**
 * Shows progress/errors on the footer line (between the icon and the link) or
 * the finished transcript as a paragraph below it. Plain text only: transcripts
 * come from audio sent by third parties (OWASP A03).
 * @param root document
 * @param messageId WhatsApp message id
 * @param entry what to show
 */
export function renderInline(root: ParentNode, messageId: string, entry: InlineEntry): void {
  const box = boxOf(root, messageId);
  const line = box?.querySelector<HTMLElement>(`[${LINE_ATTR}]`);
  const button = box?.querySelector<HTMLElement>(`[${BUTTON_ATTR}]`);
  if (!box || !line || !button) return;
  let inline = box.querySelector<HTMLElement>(`[${INLINE_ATTR}]`);
  if (!inline) {
    inline = box.ownerDocument.createElement('span');
    inline.setAttribute(INLINE_ATTR, '');
  }
  inline.textContent = entry.text;
  inline.dataset.kind = entry.kind;
  if (entry.kind === 'text') {
    box.append(inline);
  } else {
    button.before(inline);
  }
}

/**
 * Re-applies saved entries to messages whose footer was rebuilt
 * (WhatsApp recreates rows when they scroll back into view).
 * @param root document
 * @param saved message id → last entry shown
 */
export function restoreInline(root: ParentNode, saved: ReadonlyMap<string, InlineEntry>): void {
  if (!saved.size) return;
  for (const player of findVoicePlayers(root)) {
    const entry = saved.get(player.messageId);
    if (entry && !existingBox(player)?.querySelector(`[${INLINE_ATTR}]`)) {
      renderInline(root, player.messageId, entry);
    }
  }
}

/**
 * @param kind what is being shown on the footer
 * @returns the matching footer state (progress → busy, transcript → done)
 */
export function buttonStateFor(kind: InlineEntry['kind']): ButtonState {
  return kind === 'status' ? 'busy' : kind === 'text' ? 'done' : 'error';
}
