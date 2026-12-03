// speech.js: "Read aloud" for Study Buddy summaries.
// 1. If the device has a text-to-speech voice for the chosen language, use it
//    (private and free: nothing leaves the browser).
// 2. If not (common for Tamil, Telugu, Kannada, Malayalam, Bengali and Marathi), ask our
//    server for MP3 audio (POST /api/ai with action "speak") and play that instead.
import { SPEECH_LANG } from './settings.js';

let audio = null; // the <audio> object while server audio plays
let audioUrl = null;
let session = 0; // bumps on every start/stop, so late callbacks from an old reading are ignored
const audioCache = new Map(); // "language|text" -> MP3 Blob, so replaying does not download again

// Browsers load their voice list in the background; wait for it (at most 1.5 s).
function loadVoices() {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length) return resolve(voices);
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(done, 1500);
  });
}

// The best installed voice for a language: an exact match (ta-IN) first, then any variant (ta-*).
export async function findVoice(language) {
  if (!('speechSynthesis' in window)) return null;
  const voices = await loadVoices();
  const tag = (SPEECH_LANG[language] || 'en-IN').toLowerCase();
  const norm = (v) => v.lang.toLowerCase().replace('_', '-');
  return voices.find((v) => norm(v) === tag) || voices.find((v) => norm(v).split('-')[0] === language) || null;
}

// Read each line as its own utterance: Chrome can cut off one long utterance part-way.
function speakWithVoice(lines, voice, onEnd) {
  speechSynthesis.cancel();
  lines.forEach((line, i) => {
    const utter = new SpeechSynthesisUtterance(line);
    utter.voice = voice;
    utter.lang = voice.lang;
    if (i === lines.length - 1) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }
    speechSynthesis.speak(utter);
  });
}

async function fetchAudio(text, language) {
  const key = `${language}|${text}`;
  if (audioCache.has(key)) return audioCache.get(key);
  let response;
  try {
    response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'speak', language, input: text }),
    });
  } catch {
    throw new Error('Could not reach the server for read-aloud audio. Check your internet connection.');
  }
  if (!(response.headers.get('content-type') || '').startsWith('audio/')) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Read aloud is not available right now. Please try again later.');
  }
  const blob = await response.blob();
  audioCache.set(key, blob);
  return blob;
}

// Start reading `lines` aloud. `onEnd` runs when reading finishes on its own.
// Resolves to "device" or "server" (which voice source was used), or "stopped".
export async function readAloud(lines, language, onEnd) {
  stopReading();
  const id = ++session;
  const finish = () => {
    if (id === session) onEnd?.();
  };

  const voice = await findVoice(language);
  if (id !== session) return 'stopped';
  if (voice) {
    speakWithVoice(lines, voice, finish);
    return 'device';
  }

  const blob = await fetchAudio(lines.join('\n'), language);
  if (id !== session) return 'stopped';
  audioUrl = URL.createObjectURL(blob);
  audio = new Audio(audioUrl);
  audio.onended = finish;
  audio.onerror = finish;
  await audio.play();
  return 'server';
}

export function stopReading() {
  session++;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (audio) {
    audio.pause();
    audio = null;
  }
  if (audioUrl) {
    URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }
}
