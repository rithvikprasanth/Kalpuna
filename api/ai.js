// POST /api/ai: the ONLY server code in Kalpuna (a Vercel serverless function).
// The browser sends { action, language, input }. We add the secret OpenRouter key here,
// call a free model, check the answer has the right shape, and send back clean JSON.
// This is NOT a general proxy: only "roadmap", "explain", "quiz" and "speak" are allowed.
// "speak" turns a short Study Buddy summary into MP3 audio, for devices that have no
// text-to-speech voice for the chosen language (see speak() below).
import { buildMessages, LANGUAGES, RETRY_REMINDER } from './prompts.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const ACTIONS = ['roadmap', 'explain', 'quiz', 'speak'];
const MAX_INPUT = 4000;
const MAX_SPEAK_INPUT = 2000; // a 5-bullet summary is well under this
const TIME_BUDGET_MS = 55000; // the function may run 60 s (vercel.json); stop the AI call at 55 s

// Server-side limits (best effort: serverless instances keep this in memory, so a cold
// start resets it; it still stops a script from draining the free quota in minutes).
// AI answers use the SHARED OpenRouter key (free tier: 20 requests/min). Speech has its own limit.
function makeLimiter({ perIpPerMinute, perIpPerDay, allPerMinute }) {
  const hits = new Map(); // ip -> timestamps of the last 24 hours
  let allHits = [];
  // Returns 0 if the request may go ahead, or the number of seconds to wait.
  return function check(ip, now = Date.now()) {
    const minuteAgo = now - 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;
    allHits = allHits.filter((t) => t > minuteAgo);
    if (allHits.length >= allPerMinute) return 30;
    const dayList = (hits.get(ip) || []).filter((t) => t > dayAgo);
    const minuteList = dayList.filter((t) => t > minuteAgo);
    if (minuteList.length >= perIpPerMinute) return 30;
    if (dayList.length >= perIpPerDay) return 3600;
    dayList.push(now);
    allHits.push(now);
    hits.set(ip, dayList);
    if (hits.size > 5000) { // keep memory small: drop the oldest visitors
      for (const key of hits.keys()) { hits.delete(key); if (hits.size <= 4000) break; }
    }
    return 0;
  };
}
export const checkRateLimit = makeLimiter({ perIpPerMinute: 8, perIpPerDay: 50, allPerMinute: 18 });
const checkSpeakLimit = makeLimiter({ perIpPerMinute: 10, perIpPerDay: 150, allPerMinute: 60 });

function clientIp(req) {
  const h = req.headers || {};
  const first = (v) => (typeof v === 'string' ? v.split(',')[0].trim() : '');
  return first(h['x-real-ip']) || first(h['x-forwarded-for']) || req.socket?.remoteAddress || 'unknown';
}

// A student's own OpenRouter key (sent in a header, used for this one request, never stored or logged).
function readUserKey(req) {
  const value = (req.headers || {})['x-user-api-key'];
  if (value === undefined) return { key: null };
  if (typeof value !== 'string' || !/^[\x21-\x7e]{20,200}$/.test(value.trim())) return { invalid: true };
  return { key: value.trim() };
}

// ---------- small helpers ----------
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function fail(res, status, error, message) {
  send(res, status, { ok: false, error, message });
}

// Models come from the OPENROUTER_MODELS env var (comma-separated, in order of preference).
// Only FREE models are allowed: ids ending in ":free" (or the "openrouter/free" router).
// We do not add "openrouter/free" automatically: in testing it picked tiny models that
// returned empty answers, so it is only used if you list it yourself.
function getModels() {
  const list = (process.env.OPENROUTER_MODELS || '')
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m.endsWith(':free') || m === 'openrouter/free');
  return list.length ? list.slice(0, 3) : ['openrouter/free'];
}

// Pull a JSON object out of a model reply (models sometimes add ```json fences or text).
function extractJson(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/```(?:json)?/gi, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// ---------- validators: return clean data, or null if the shape is wrong ----------
function validateRoadmap(obj) {
  if (!obj || !Array.isArray(obj.weeks) || obj.weeks.length === 0) return null;
  const weeks = [];
  obj.weeks.slice(0, 52).forEach((w, i) => {
    if (!w || !Array.isArray(w.topics)) return;
    const topics = w.topics
      .filter((t) => t && str(t.title))
      .slice(0, 8)
      .map((t) => ({
        title: str(t.title, 120),
        description: str(t.description, 300),
        estHours: Math.min(40, Math.max(0.5, Number(t.estHours) || 1)),
      }));
    if (topics.length) {
      weeks.push({ week: weeks.length + 1, title: str(w.title, 120) || `Week ${i + 1}`, focus: str(w.focus, 300), topics });
    }
  });
  if (!weeks.length) return null;
  return { title: str(obj.title, 120) || 'My study roadmap', weeks };
}

function validateExplain(text) {
  if (typeof text !== 'string') return null;
  const bullets = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line.length > 2 && !/^```/.test(line))
    .slice(0, 6)
    .map((line) => line.slice(0, 400));
  return bullets.length >= 2 ? { bullets } : null;
}

function validateQuiz(obj) {
  if (!obj || !Array.isArray(obj.questions)) return null;
  const questions = obj.questions
    .map((q) => {
      if (!q || !str(q.question) || !Array.isArray(q.options) || q.options.length !== 4) return null;
      const options = q.options.map((o) => str(String(o ?? ''), 200));
      if (options.some((o) => !o)) return null;
      let correct = q.correct;
      if (typeof correct === 'string' && /^[A-Da-d]$/.test(correct.trim())) {
        correct = correct.trim().toUpperCase().charCodeAt(0) - 65; // "B" -> 1
      }
      correct = Number(correct);
      if (!Number.isInteger(correct) || correct < 0 || correct > 3) return null;
      return { question: str(q.question, 300), options, correct, explanation: str(q.explanation, 300) };
    })
    .filter(Boolean)
    .slice(0, 3);
  return questions.length >= 2 ? { questions } : null;
}

function parseReply(action, text, model) {
  let data;
  if (action === 'roadmap') data = validateRoadmap(extractJson(text));
  else if (action === 'quiz') data = validateQuiz(extractJson(text));
  else data = validateExplain(text);
  // Log unreadable replies (model name + length only, never the key) to help debugging.
  if (!data) console.error(`[api/ai] unreadable ${action} reply from ${model}: ${String(text || '').length} chars`);
  return data;
}

// ---------- mock mode (local testing only: set AI_MOCK=1 in .env) ----------
function mockData(action) {
  if (action === 'roadmap') {
    return {
      title: 'Mock roadmap',
      weeks: [
        { week: 1, title: 'Basics', focus: 'Mock focus', topics: [{ title: 'Topic A', description: 'Mock', estHours: 2 }, { title: 'Topic B', description: 'Mock', estHours: 2 }] },
        { week: 2, title: 'Practice', focus: 'Mock focus', topics: [{ title: 'Topic C', description: 'Mock', estHours: 4 }] },
      ],
    };
  }
  if (action === 'explain') return { bullets: ['Mock point one.', 'Mock point two.', 'Mock point three.'] };
  return {
    questions: [0, 1, 2].map((i) => ({ question: `Mock question ${i + 1}?`, options: ['A', 'B', 'C', 'D'], correct: i, explanation: 'Mock.' })),
  };
}

// ---------- the OpenRouter call ----------
async function callOpenRouter(messages, models, timeoutMs, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Kalpuna',
      },
      body: JSON.stringify({
        model: models[0],
        models, // fallback list: if one model is busy, OpenRouter tries the next
        messages,
        temperature: 0.4,
        max_tokens: 6000, // enough for a 25-week plan
        // Turn off "thinking": it doubled the time and used up the token budget, which cut
        // long roadmaps off mid-JSON. (Docs: openrouter.ai/docs -> Reasoning Tokens.)
        // Only use models whose reasoning is NOT mandatory (see README).
        reasoning: { enabled: false },
      }),
    });
    const data = await response.json().catch(() => ({}));
    const errCode = data?.error?.code;
    if (response.status === 401 || errCode === 401) return { error: 'invalid_key' };
    if (response.status === 429 || errCode === 429) return { error: 'rate_limited' };
    if (!response.ok || data.error) {
      console.error('[api/ai] OpenRouter error', response.status, data?.error?.message || '');
      return { error: 'upstream' };
    }
    return { text: data?.choices?.[0]?.message?.content || '', model: data.model || models[0] };
  } catch (err) {
    if (err.name === 'AbortError') return { error: 'timeout' };
    console.error('[api/ai] fetch failed:', err.message);
    return { error: 'upstream' };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- speech (Read aloud fallback) ----------
// Many devices have no text-to-speech voice for Tamil, Telugu, Kannada, Malayalam, Bengali or
// Marathi (Chrome on Windows only has English and Hindi). For those, the browser asks us for audio.
// We use Google Translate's free speech service (the same one the open-source gTTS library uses).
// It has no key and no official API, so it may change; the app then falls back to device voices.
// It accepts about 200 characters per request, so we split the text and join the MP3 parts.
const TTS_URL = 'https://translate.google.com/translate_tts';
const TTS_CHUNK = 180;

// Split text into pieces of at most TTS_CHUNK characters, at sentence ends or spaces where possible.
export function splitForSpeech(text) {
  const sentences = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?।॥;:])\s+/);
  const pieces = [];
  let current = '';
  const push = (s) => { if (s.trim()) pieces.push(s.trim()); };
  for (const sentence of sentences) {
    for (const word of sentence.split(' ')) {
      // A single "word" longer than the limit (rare) is cut into fixed-size parts.
      const parts = word.length > TTS_CHUNK ? word.match(new RegExp(`.{1,${TTS_CHUNK}}`, 'gu')) : [word];
      for (const part of parts) {
        if (current && (current + ' ' + part).length > TTS_CHUNK) { push(current); current = part; }
        else current = current ? current + ' ' + part : part;
      }
    }
    push(current); // start each sentence in a new piece, so speech pauses naturally
    current = '';
  }
  return pieces;
}

async function fetchSpeechPart(text, language) {
  const params = new URLSearchParams({ ie: 'UTF-8', client: 'tw-ob', tl: language, q: text });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${TTS_URL}?${params}`, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    const type = response.headers.get('content-type') || '';
    if (!response.ok || !type.startsWith('audio/')) throw new Error(`speech service answered ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

async function speak(res, text, language) {
  const pieces = splitForSpeech(text);
  try {
    // Fetch the parts 4 at a time, keeping their order. MP3 files can simply be joined.
    const audio = [];
    for (let i = 0; i < pieces.length; i += 4) {
      audio.push(...(await Promise.all(pieces.slice(i, i + 4).map((p) => fetchSpeechPart(p, language)))));
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(Buffer.concat(audio));
  } catch (err) {
    console.error('[api/ai] speech failed:', err.message);
    return fail(res, 502, 'speech_failed', 'The free speech service is not answering right now. Please try again later.');
  }
}

const FRIENDLY = {
  rate_limited: 'The free AI is busy right now (rate limit reached). Please try again in a minute.',
  timeout: 'The free AI took too long to answer. Please try again.',
  invalid_key: 'OpenRouter did not accept that API key. Check it in Settings, or remove it to use the shared AI.',
  upstream: 'The AI service had a problem. Please try again in a moment.',
  bad_output: 'The AI gave an answer we could not read. Please try again.',
};
const STATUS = { invalid_key: 401, rate_limited: 429, timeout: 504, upstream: 502, bad_output: 502 };

// Roadmap goals with swear words are refused before any AI call. The prompt also tells the
// AI to refuse rude goals, which catches spellings this list misses.
// Romanised words (English, Hinglish, other Indian languages, a few European ones) match as
// whole words only, so "class", "Scunthorpe" or "Dickens" still work. Left out on purpose
// because they are also normal words or topics: bc, mc, chod ("leave"), magi, poori, sule,
// otha, sunni (Sunni Islam), dick (Moby Dick), fuk- (Fukushima), wank- (Wankel), pornography.
const SWEAR_LATIN = new RegExp(`(?<![\\p{L}\\p{N}])(${[
  '\\w*fuck\\w*', 'fuk', 'fuks', 'fukin\\w*', 'fukk\\w*', 'phuck\\w*', 'fck\\w*', 'shit', 'shits', 'shitty', 'shitting', 'shithead\\w*', 'bullshit\\w*',
  'bitch\\w*', 'bastards?', 'ass', 'asses', 'asshole\\w*', 'arsehole\\w*', 'dickhead\\w*', 'cunt\\w*',
  'pussy', 'pussies', 'slut\\w*', 'whore\\w*', 'porn', 'porno', 'nigga\\w*', 'nigger\\w*', 'fag', 'fags', 'faggot\\w*',
  'wank', 'wanker\\w*', 'wanking', 'twat\\w*', 'bollocks', 'motherf\\w*',
  // Hindi / Hinglish
  'chutiy\\w*', 'chut', 'choot', 'chodu', 'chudai', 'madarchod\\w*', 'maderchod\\w*', 'behe?nchod\\w*', 'bhe?nchod\\w*',
  'benchod\\w*', 'bsdk', 'bhosd\\w*', 'gaand\\w*', 'gandu', 'gaandu', 'lauda', 'laude', 'lavda', 'lavde', 'lawda', 'lawde',
  'loda', 'lodu', 'randi\\w*', 'harami\\w*', 'haramkhor', 'kamina', 'kamine', 'kameena', 'kameene', 'jhaat\\w*', 'jhant\\w*', 'tatti',
  // Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi
  'punda\\w*', 'pundai', 'thevidiya\\w*', 'thevdiya\\w*', 'ommala', 'oombu\\w*', 'koothi\\w*',
  'dengey', 'dengu', 'dengutha', 'lanja\\w*', 'puku', 'pooku', 'modda', 'kojja', 'soole\\w*', 'bolimag\\w*', 'sulemag\\w*', 'tullu',
  'myre', 'myru', 'mairu', 'thayoli\\w*', 'pundachi\\w*', 'kunna', 'kunne', 'bokachoda\\w*', 'khanki\\w*',
  'zavadya', 'zhavadya', 'bhadwa\\w*', 'bhadve', 'bhadava',
  // Spanish, French, German, Italian
  'puta', 'putas', 'puto', 'mierda', 'joder', 'cabron', 'cabrón', 'putain', 'merde', 'scheisse', 'scheiße', 'cazzo', 'vaffanculo',
].join('|')})(?![\\p{L}\\p{N}])`, 'iu');

// Native-script words, matched anywhere in the goal (word edges don't work for these scripts).
// Left out on purpose: गांड (part of गांडीव, Arjuna's bow) and চোদ (part of চোদ্দ, "fourteen").
const SWEAR_NATIVE = [
  'चूतिया', 'चुतिया', 'चूत', 'भेनचोद', 'बहनचोद', 'बहेनचोद', 'मादरचोद', 'भोसड़', 'भोसडी', 'गांडू', 'रंडी', 'हरामी', 'लौड़ा', 'लवड़ा', 'झवाड्या', 'भडवा', 'भड़वा',
  'புண்ட', 'தேவிடியா', 'தேவுடியா', 'ஓம்மால', 'దెంగ', 'లంజ', 'పూకు', 'మొడ్డ', 'ಸೂಳೆ', 'ಬೋಳಿಮಗ', 'ತುಲ್ಲು',
  'മൈര', 'തായോളി', 'খানকি', 'বোকাচোদা',
].map((w) => w.normalize('NFC'));

// Undo common disguises: digits and symbols for letters (sh1t, a$$), and * for a hidden letter (f*ck).
const LOOKALIKES = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
function hasSwearWord(text) {
  const lower = text.normalize('NFC').toLowerCase();
  if (SWEAR_NATIVE.some((w) => lower.includes(w))) return true;
  const plain = lower.replace(/[0134578@$!]/g, (c) => LOOKALIKES[c]);
  if (SWEAR_LATIN.test(plain)) return true;
  // A word with stars in it ("f*ck", "motherf***er"): try each star as any letter.
  return plain.split(/[^\p{L}*]+/u).some((word) => word.includes('*') && /\p{L}.*\p{L}/u.test(word) &&
    ['fuck', 'motherfucker', 'shit', 'bitch', 'cunt', 'chutiya', 'bhenchod', 'madarchod', 'asshole']
      .some((bad) => new RegExp(`^${word.replace(/\*/g, '\\p{L}')}$`, 'u').test(bad)));
}

// The AI answers {"error":"unclear_goal"} when the goal is gibberish or not something you can study.
const isUnclearGoal = (text) => extractJson(text)?.error === 'unclear_goal';

// ---------- handler (works on Vercel and in dev-server.js) ----------
export default async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed', 'Use POST.');

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return fail(res, 400, 'bad_request', 'The request was not valid JSON.');
  }
  const { action, language = 'en', input } = body || {};

  if (!ACTIONS.includes(action)) return fail(res, 400, 'bad_request', 'Unknown action.');
  if (!Object.hasOwn(LANGUAGES, language)) return fail(res, 400, 'bad_request', 'Unsupported language.');
  if (typeof input !== 'string' || !input.trim()) return fail(res, 400, 'bad_request', 'Input is empty.');
  if (input.length > MAX_INPUT) return fail(res, 400, 'bad_request', `Input is too long (max ${MAX_INPUT} characters).`);

  // Read aloud audio: no AI and no OpenRouter key involved, so it has its own limit and returns MP3.
  if (action === 'speak') {
    if (input.length > MAX_SPEAK_INPUT) return fail(res, 400, 'bad_request', `Text is too long to read aloud (max ${MAX_SPEAK_INPUT} characters).`);
    const wait = checkSpeakLimit(clientIp(req));
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      return fail(res, 429, 'too_many_requests', 'Too many read-aloud requests. Please wait a minute and try again.');
    }
    return speak(res, input, language);
  }

  if (action === 'roadmap' && hasSwearWord(input)) {
    return fail(res, 400, 'bad_request', 'Please describe your goal without swear words, for example "Python for data analysis".');
  }

  const user = readUserKey(req);
  if (user.invalid) return fail(res, 400, 'bad_request', 'The API key looks wrong. It should be one line with no spaces.');

  // Shared key: apply the server-side limits. A student's own key skips them (it has its own quota).
  if (!user.key) {
    const wait = checkRateLimit(clientIp(req));
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      return fail(res, 429, 'too_many_requests', wait > 60
        ? "You have used today's share of the free AI. Try again tomorrow, or add your own free OpenRouter key in Settings."
        : 'Too many AI requests too quickly. Please wait a minute and try again.');
    }
  }

  if (process.env.AI_MOCK === '1') {
    return send(res, 200, { ok: true, action, model: 'mock', data: mockData(action) });
  }
  const apiKey = user.key || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return fail(res, 500, 'no_key', 'The AI is not set up yet (the server has no OpenRouter key).');
  }

  const started = Date.now();
  const models = getModels();
  const messages = buildMessages(action, language, input.trim());

  // First try.
  let result = await callOpenRouter(messages, models, TIME_BUDGET_MS, apiKey);
  if (result.error) return fail(res, STATUS[result.error], result.error, FRIENDLY[result.error]);
  if (action === 'roadmap' && isUnclearGoal(result.text)) {
    return fail(res, 422, 'unclear_goal', "That doesn't look like something to study. Try a clear subject or skill, for example \"Class 10 algebra\" or \"Learn guitar chords\".");
  }
  let data = parseReply(action, result.text, result.model);

  // Retry once if the shape was wrong (and there is time left).
  const left = TIME_BUDGET_MS - (Date.now() - started);
  if (!data && left > 15000) {
    const retryMessages = [...messages, { role: 'assistant', content: result.text.slice(0, 6000) }, { role: 'user', content: RETRY_REMINDER }];
    result = await callOpenRouter(retryMessages, models, left, apiKey);
    if (result.error) return fail(res, STATUS[result.error], result.error, FRIENDLY[result.error]);
    data = parseReply(action, result.text, result.model);
  }

  if (!data) return fail(res, 502, 'bad_output', FRIENDLY.bad_output);
  return send(res, 200, { ok: true, action, model: result.model, data });
}
