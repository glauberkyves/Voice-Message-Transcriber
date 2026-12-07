// Runs in world: "MAIN" (page context).
// Patches HTMLMediaElement.src at document_start, before any site JS runs.
//
// Captured patterns (manifest limits which sites this script is injected on):
//   • blob: URLs  — WhatsApp Web and Telegram Web download audio locally first
//   • Discord CDN voice messages — signed HTTPS URLs from cdn.discordapp.com
//
// The manifest injects this at page load; the service worker also injects it
// into tabs that were already open at install/update time. The page's window
// keeps a handle to the installed copy: the same version injected twice stays
// single (patching twice would post every event twice), while a newer version
// uninstalls the older copy and takes over — otherwise an update would only
// reach open tabs after a manual reload.
import { createPendingCapture } from '../shared/capture.ts';

/** Bump when the interceptor's behaviour changes, so open tabs pick it up. */
const VERSION = 2;
/** How long after a transcribe-button click the next voice audio is claimed for it. */
const CAPTURE_TTL_MS = 15_000;
const MARKER = '__waTranscriberInterceptor';

/** What the page's window holds under MARKER (v1 held a bare `true`). */
interface InstalledCopy {
  version: number;
  uninstall(): void;
}

const host = window as unknown as Record<string, InstalledCopy | true | undefined>;
const existing = host[MARKER];
if (existing === undefined) {
  register(install());
} else if (existing !== true && existing.version < VERSION) {
  existing.uninstall();
  register(install());
}
// existing === true: a v1 copy, which cannot be removed. Installing on top of
// it would double every report, so it stays; the content script notices the
// missing CAPTURE_ARMED ack and asks the user to reload the page.

function register(uninstall: () => void): void {
  Object.defineProperty(window, MARKER, {
    value: { version: VERSION, uninstall } satisfies InstalledCopy,
    configurable: true,
    writable: true,
  });
}

function isVoiceSrc(src: string): boolean {
  return src.startsWith('blob:') || (src.includes('cdn.discordapp.com') && src.includes('voice-message'));
}

function post(data: Record<string, unknown>): void {
  window.postMessage({ source: 'WA_TRANSCRIBER', ...data }, window.location.origin);
}

/**
 * Patches the media element prototype and listens to the content script.
 * @returns a function that restores everything it changed
 */
function install(): () => void {
  let isSilentMode = false;
  // Armed by the transcribe button: the next voice audio WhatsApp plays was
  // started by the extension, not the user, so it is captured muted and paused.
  const requested = createPendingCapture<true>(CAPTURE_TTL_MS);

  /**
   * Report the audio of a button-triggered play and silence it: muted right
   * away, paused as soon as it starts. The user asked for text, not sound.
   */
  function claimForButton(audio: HTMLAudioElement, src: string): void {
    audio.muted = true;
    audio.addEventListener('playing', () => {
      audio.pause();
      audio.muted = isSilentMode;
    }, { once: true });
    post({ type: 'AUDIO_SRC_SET', blobUrl: src, requested: true });
  }

  /** Called for every voice-looking src the page sets or plays. */
  function onVoiceAudio(audio: HTMLAudioElement, src: string, fromPlay: boolean): void {
    if (requested.take(Date.now())) claimForButton(audio, src);
    else if (fromPlay) audio.muted = isSilentMode;
    else post({ type: 'AUDIO_SRC_SET', blobUrl: src });
  }

  const onMessage = (event: MessageEvent) => {
    if (event.source !== window || event.data?.source !== 'WA_TRANSCRIBER_CONTENT') return;
    if (event.data.type === 'ARM_CAPTURE') {
      requested.arm(true, Date.now());
      post({ type: 'CAPTURE_ARMED' });
    } else if (event.data.type === 'SYNC_SILENT_MODE') {
      isSilentMode = !!event.data.silentMode;
      // Update currently existing audio elements instantly
      document.querySelectorAll('audio').forEach((audio) => {
        if (isVoiceSrc(audio.src || '')) audio.muted = isSilentMode;
      });
    }
  };
  window.addEventListener('message', onMessage);

  // 1. Intercept `src` assignment to catch new voice messages
  const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  if (descriptor?.set) {
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      set(value: string) {
        if (typeof value === 'string' && this instanceof HTMLAudioElement && isVoiceSrc(value)) {
          onVoiceAudio(this, value, false);
        }
        descriptor.set!.call(this, value);
      },
      get() {
        return descriptor.get!.call(this);
      },
      configurable: true,
    });
  }

  // 2. Intercept `play()`: enforce the mute state, and catch a message played
  //    before — WhatsApp keeps its audio element and only calls play() again,
  //    so the src setter above never fires for it.
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (this instanceof HTMLAudioElement && isVoiceSrc(this.src || '')) {
      onVoiceAudio(this, this.src, true);
    }
    return origPlay.call(this);
  };

  return () => {
    window.removeEventListener('message', onMessage);
    if (descriptor) Object.defineProperty(HTMLMediaElement.prototype, 'src', descriptor);
    HTMLMediaElement.prototype.play = origPlay;
  };
}
