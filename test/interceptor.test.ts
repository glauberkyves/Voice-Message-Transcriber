import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const MARKER = '__waTranscriberInterceptor';
const BLOB = 'blob:https://web.whatsapp.com/1234';
let loads = 0;

interface Page {
  dom: JSDOM;
  /** Messages the interceptor posted to the page. */
  posted: Array<Record<string, unknown>>;
  /** Simulate the content script posting to the interceptor. */
  fromContent(data: Record<string, unknown>): void;
  newAudio(): HTMLAudioElement;
}

/** A WhatsApp-like page with the interceptor's globals pointing at it. */
function page(): Page {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://web.whatsapp.com/' });
  const w = dom.window as unknown as Window & typeof globalThis;
  Object.assign(globalThis, {
    window: w,
    document: w.document,
    HTMLMediaElement: w.HTMLMediaElement,
    HTMLAudioElement: w.HTMLAudioElement,
  });
  const posted: Array<Record<string, unknown>> = [];
  w.addEventListener('message', (e) => {
    if (e.data?.source === 'WA_TRANSCRIBER') posted.push(e.data);
  });
  return {
    dom,
    posted,
    fromContent(data) {
      w.dispatchEvent(new w.MessageEvent('message', {
        data: { source: 'WA_TRANSCRIBER_CONTENT', ...data }, source: w, origin: w.location.origin,
      }));
    },
    newAudio: () => new w.Audio(),
  };
}

/** Run the interceptor script as a fresh copy (as a new extension version would). */
async function loadInterceptor(): Promise<void> {
  await import(`../src/injected/interceptor.ts?copy=${++loads}`);
}

// jsdom delivers postMessage on a timer; under a loaded parallel run one
// macrotask is not always enough, so give it a few.
const tick = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 5)); };

test('acknowledges ARM_CAPTURE so the content script knows the capture is live', async () => {
  const p = page();
  await loadInterceptor();
  p.fromContent({ type: 'ARM_CAPTURE' });
  await tick();
  assert.deepEqual(p.posted.map((m) => m.type), ['CAPTURE_ARMED']);
});

test('after arming, the next voice audio is handed over as requested and muted', async () => {
  const p = page();
  await loadInterceptor();
  p.fromContent({ type: 'ARM_CAPTURE' });
  const audio = p.newAudio();
  audio.src = BLOB;
  await tick();
  const report = p.posted.find((m) => m.type === 'AUDIO_SRC_SET');
  assert.deepEqual(report, { source: 'WA_TRANSCRIBER', type: 'AUDIO_SRC_SET', blobUrl: BLOB, requested: true });
  assert.equal(audio.muted, true, 'the user asked for text, not sound');
});

test('the capture is one-shot: the following audio is reported normally', async () => {
  const p = page();
  await loadInterceptor();
  p.fromContent({ type: 'ARM_CAPTURE' });
  p.newAudio().src = BLOB;
  p.newAudio().src = `${BLOB}-2`;
  await tick();
  const reports = p.posted.filter((m) => m.type === 'AUDIO_SRC_SET');
  assert.equal(reports.length, 2);
  assert.equal(reports[0].requested, true);
  assert.equal(reports[1].requested, undefined);
});

test('a newer copy replaces the one already in the page instead of bailing out', async () => {
  // Updating the extension re-injects the script into open tabs. The old copy
  // used to win, so the new features silently never ran until a page reload.
  const p = page();
  await loadInterceptor();
  const first = (window as unknown as Record<string, { version: number }>)[MARKER];
  first.version = 0; // pretend it is an older release
  await loadInterceptor();
  p.fromContent({ type: 'ARM_CAPTURE' });
  p.newAudio().src = BLOB;
  await tick();
  assert.equal(p.posted.filter((m) => m.type === 'CAPTURE_ARMED').length, 1, 'only one copy listening');
  assert.equal(p.posted.filter((m) => m.type === 'AUDIO_SRC_SET').length, 1, 'each audio reported once');
});

test('the same version injected twice installs only once', async () => {
  const p = page();
  await loadInterceptor();
  await loadInterceptor();
  p.newAudio().src = BLOB;
  await tick();
  assert.equal(p.posted.filter((m) => m.type === 'AUDIO_SRC_SET').length, 1);
});

test('a legacy copy that cannot be removed is left alone (no double reports)', async () => {
  const p = page();
  Object.defineProperty(window, MARKER, { value: true, configurable: true });
  await loadInterceptor();
  p.fromContent({ type: 'ARM_CAPTURE' });
  await tick();
  assert.equal(p.posted.length, 0, 'no ack: the content script then asks for a page reload');
});

test('uninstall restores the native media element behaviour', async () => {
  const p = page();
  await loadInterceptor();
  (window as unknown as Record<string, { uninstall(): void }>)[MARKER].uninstall();
  p.newAudio().src = BLOB;
  p.fromContent({ type: 'ARM_CAPTURE' });
  await tick();
  assert.equal(p.posted.length, 0);
});
