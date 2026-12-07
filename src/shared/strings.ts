/**
 * All user-facing strings, in English and Brazilian Portuguese.
 *
 * The language follows the browser (`navigator.language`), not chrome.i18n:
 * the offscreen document only gets the messaging part of `chrome.runtime`, and
 * it writes status lines too. `navigator` exists in every context (page,
 * service worker, offscreen), so one table serves them all.
 */

import type { ModelId } from './types.ts';

export type Locale = 'en' | 'pt';

const EN = {
  locale: 'en' as Locale,

  // Panel header
  title: '🎙 Transcriptions',
  titleWithCount: (n: number) => `🎙 Transcriptions (${n})`,

  // Empty state
  emptyTitle: 'No transcriptions yet',
  emptyHint: 'Keep this panel open and play',
  emptyHint2: 'any voice message to transcribe it',

  // Header button tooltips
  tipPause: 'Pause — keep panel open but stop transcribing',
  tipResume: 'Resume transcribing new messages',
  tipCopyAll: 'Copy all transcriptions',
  tipClearList: 'Remove visible transcriptions from the list',
  tipSettings: 'Settings',
  tipClose: 'Hide panel (reopen from extension icon)',
  tipStop: 'Stop current transcription',
  tipSilentOff: 'Silent Mode: OFF — click to mute audio while transcribing',
  tipSilentOn: 'Silent Mode: ON — audio muted while transcribing (click to unmute)',

  // Settings
  labelModel: 'WHISPER MODEL',
  labelLanguage: 'TRANSCRIPTION LANGUAGE',
  labelTimestamps: 'Show timestamps in transcription',
  labelInlineText: 'TEXT UNDER VOICE MESSAGES',
  labelInlineFontSize: 'Size',
  labelInlineLineHeight: 'Line spacing',
  labelBlockRepetitions: 'Prevent repetition loops (may slightly alter wording)',
  settingsNote: 'ℹ The new model will be used from the next transcription',
  downloadModel: '⬇ Download / load selected model',
  modelDownloaded: '✓ Model ready',
  promptSelectLanguage: 'Please select a language to enable transcriptions.',
  selectLanguagePlaceholder: 'Select a language...',
  autoDetectLanguage: '🌐 Auto-detect',
  autoDetectNote:
    'ℹ Whisper guesses the language from the audio. Short or quiet clips are ' +
    'where it guesses wrong — the language it picked is shown while transcribing.',
  labelExport: '💾 Export transcriptions (.txt)',
  tipExport: 'Download all transcriptions as a text file',
  labelClearCache: '↺ Clear memory (re-transcribe same messages)',
  tipClearCache: 'Clears processed-audio cache — does not delete downloaded AI models',
  modelNotes: {
    'onnx-community/whisper-tiny': 'fastest · lowest accuracy',
    'onnx-community/whisper-base': 'fast · light',
    'onnx-community/whisper-small': 'accurate · lighter download',
    'onnx-community/whisper-large-v3-turbo': 'most accurate · default',
  } as Record<ModelId, string>,

  // Content-script status messages
  decodingAudio: 'Decoding audio...',
  decodeError: 'Unable to decode audio (unsupported format?)',
  audioTooShort: 'Voice message too short to transcribe',
  audioQuiet: (dur: string) =>
    `Audio is very quiet (${dur}) — transcription may be inaccurate`,
  sendingToWhisper: (dur: string) => `Audio ${dur} — sending to Whisper...`,
  modelNotReady: 'Model not ready — open settings to download it first',
  noTextInVoice: 'Voice message contains no speech.',
  transcriptionFailed: 'Transcription failed',
  downloadingModel: (pct: number) => pct === 100 ? 'Initializing Whisper model...' : `Downloading Whisper model: ${pct}%`,
  /**
   * Model progress line. `fromCache`: the files are already on disk and only
   * being read back into memory (e.g. after the extension was reloaded), which
   * fires the same progress events as a download.
   */
  modelProgress: (pct: number, fromCache: boolean): string =>
    fromCache && pct < 100 ? `Loading Whisper model: ${pct}%` : EN.downloadingModel(pct),
  /** Shown under the download button once every byte is in and ORT starts compiling. */
  compilingModel: 'Compiling (this may take a minute)...',

  // Whisper offscreen status messages
  loadingModel: (label: string) => `Loading ${label}...`,
  modelReady: 'Model ready ✓',
  downloadError: (msg: string) => `Download error: ${msg}`,
  inQueueBubble: (dur: string) => `⏳ In queue... (${dur})`,
  transcribingBubble: 'Transcribing...',
  transcribing: (label: string) =>
    `Transcribing with ${label} (this may take a minute)...`,
  detectingLanguage: 'Detecting language...',
  transcribingDetected: (label: string, language: string) =>
    `🌐 ${language} detected — transcribing with ${label} (this may take a minute)...`,
  languageDetectFailed: (label: string) =>
    `🌐 Could not detect the language, assuming English — transcribing with ${label}...`,
  noiseOnly: (text: string) =>
    `Whisper detected only noise: "${text}" — try with a clearer voice message`,
  noText: 'No text detected',
  whisperError: (msg: string) => `Whisper error: ${msg}`,
  transcriptionStopped: 'Transcription stopped.',

  // Model deletion / download state
  deleteModel: '🗑 Delete model from device',
  deleteModelTitle: 'Remove downloaded model files from browser cache',
  anotherModelDownloading: '⏳ Another model is downloading…',
  modelLoadStalled: (label: string) =>
    `⚠ ${label} stopped responding while loading — click the button to retry`,

  // Transcribe link under each voice message
  transcribeButton: 'Transcribe',
  transcribeRetry: 'Try again',
  tipTranscribeVoice: 'Transcribe this voice message on your computer (nothing is sent)',
  inlineTranscribing: 'Transcribing…',
  inlineNoAudio: 'Could not get the audio.',
  inlineFailed: 'Could not transcribe.',
  inlineTooShort: 'Too short to transcribe.',
  inlineNoSpeech: 'No speech in this audio.',
  inlineStopped: 'Transcription stopped.',
  inlineChooseLanguage: 'Pick a language in the extension panel.',
  inlineReloadPage: 'Extension updated. Reload the page (F5).',

  // Copy interaction
  clickToCopy: 'Click to copy',
  copied: '✓ Copied!',
};

export type Strings = typeof EN;

const PT: Strings = {
  locale: 'pt',

  title: '🎙 Transcrições',
  titleWithCount: (n) => `🎙 Transcrições (${n})`,

  emptyTitle: 'Nenhuma transcrição ainda',
  emptyHint: 'Deixe este painel aberto e toque',
  emptyHint2: 'qualquer áudio para transcrevê-lo',

  tipPause: 'Pausar: o painel fica aberto, mas para de transcrever',
  tipResume: 'Voltar a transcrever novos áudios',
  tipCopyAll: 'Copiar todas as transcrições',
  tipClearList: 'Tirar da lista as transcrições visíveis',
  tipSettings: 'Configurações',
  tipClose: 'Esconder o painel (reabra pelo ícone da extensão)',
  tipStop: 'Parar a transcrição atual',
  tipSilentOff: 'Modo silencioso: DESLIGADO. Clique para mutar o áudio ao transcrever',
  tipSilentOn: 'Modo silencioso: LIGADO. O áudio fica mudo ao transcrever (clique para desligar)',

  labelModel: 'MODELO WHISPER',
  labelLanguage: 'IDIOMA DA TRANSCRIÇÃO',
  labelTimestamps: 'Mostrar marcações de tempo na transcrição',
  labelInlineText: 'TEXTO ABAIXO DOS ÁUDIOS',
  labelInlineFontSize: 'Tamanho',
  labelInlineLineHeight: 'Espaçamento',
  labelBlockRepetitions: 'Evitar repetições em loop (pode mudar um pouco o texto)',
  settingsNote: 'ℹ O novo modelo vale a partir da próxima transcrição',
  downloadModel: '⬇ Baixar / carregar o modelo escolhido',
  modelDownloaded: '✓ Modelo pronto',
  promptSelectLanguage: 'Escolha um idioma para ativar as transcrições.',
  selectLanguagePlaceholder: 'Escolha um idioma...',
  autoDetectLanguage: '🌐 Detectar automaticamente',
  autoDetectNote:
    'ℹ O Whisper adivinha o idioma pelo áudio. Áudios curtos ou baixos são ' +
    'onde ele mais erra; o idioma escolhido aparece durante a transcrição.',
  labelExport: '💾 Exportar transcrições (.txt)',
  tipExport: 'Baixar todas as transcrições num arquivo de texto',
  labelClearCache: '↺ Limpar memória (transcrever de novo os mesmos áudios)',
  tipClearCache: 'Apaga o cache de áudios processados. Não apaga os modelos baixados',
  modelNotes: {
    'onnx-community/whisper-tiny': 'o mais rápido · menos preciso',
    'onnx-community/whisper-base': 'rápido · leve',
    'onnx-community/whisper-small': 'preciso · download menor',
    'onnx-community/whisper-large-v3-turbo': 'o mais preciso · padrão',
  },

  decodingAudio: 'Decodificando o áudio...',
  decodeError: 'Não deu para decodificar o áudio (formato não suportado?)',
  audioTooShort: 'Áudio curto demais para transcrever',
  audioQuiet: (dur) => `Áudio muito baixo (${dur}). A transcrição pode sair imprecisa`,
  sendingToWhisper: (dur) => `Áudio de ${dur}, enviando ao Whisper...`,
  modelNotReady: 'Modelo não está pronto. Abra as configurações e baixe-o primeiro',
  noTextInVoice: 'O áudio não tem fala.',
  transcriptionFailed: 'A transcrição falhou',
  downloadingModel: (pct) => pct === 100 ? 'Iniciando o modelo Whisper...' : `Baixando o modelo Whisper: ${pct}%`,
  modelProgress: (pct, fromCache) =>
    fromCache && pct < 100 ? `Carregando o modelo Whisper: ${pct}%` : PT.downloadingModel(pct),
  compilingModel: 'Compilando (pode levar um minuto)...',

  loadingModel: (label) => `Carregando ${label}...`,
  modelReady: 'Modelo pronto ✓',
  downloadError: (msg) => `Erro no download: ${msg}`,
  inQueueBubble: (dur) => `⏳ Na fila... (${dur})`,
  transcribingBubble: 'Transcrevendo...',
  transcribing: (label) => `Transcrevendo com ${label} (pode levar um minuto)...`,
  detectingLanguage: 'Detectando o idioma...',
  transcribingDetected: (label, language) =>
    `🌐 ${language} detectado. Transcrevendo com ${label} (pode levar um minuto)...`,
  languageDetectFailed: (label) =>
    `🌐 Não deu para detectar o idioma, usando inglês. Transcrevendo com ${label}...`,
  noiseOnly: (text) =>
    `O Whisper só ouviu ruído: "${text}". Tente com um áudio mais claro`,
  noText: 'Nenhum texto detectado',
  whisperError: (msg) => `Erro do Whisper: ${msg}`,
  transcriptionStopped: 'Transcrição interrompida.',

  deleteModel: '🗑 Apagar o modelo deste computador',
  deleteModelTitle: 'Remove os arquivos do modelo do cache do navegador',
  anotherModelDownloading: '⏳ Outro modelo está sendo baixado…',
  modelLoadStalled: (label) =>
    `⚠ ${label} parou de responder ao carregar. Clique no botão para tentar de novo`,

  transcribeButton: 'Transcrever',
  transcribeRetry: 'Tentar de novo',
  tipTranscribeVoice: 'Transcrever este áudio no seu computador (nada é enviado)',
  inlineTranscribing: 'Transcrevendo…',
  inlineNoAudio: 'Não consegui pegar o áudio.',
  inlineFailed: 'Não consegui transcrever.',
  inlineTooShort: 'Áudio curto demais.',
  inlineNoSpeech: 'Nenhuma fala no áudio.',
  inlineStopped: 'Transcrição interrompida.',
  inlineChooseLanguage: 'Escolha o idioma no painel da extensão.',
  inlineReloadPage: 'Extensão atualizada. Recarregue a página (F5).',

  clickToCopy: 'Clique para copiar',
  copied: '✓ Copiado!',
};

/**
 * @param language a BCP 47 tag such as `navigator.language` (`'pt-BR'`, `'en-US'`)
 * @returns Portuguese for any `pt*` tag, English otherwise
 */
export function stringsFor(language: string | undefined): Strings {
  return language?.toLowerCase().startsWith('pt') ? PT : EN;
}

export const S: Strings = stringsFor(globalThis.navigator?.language);
