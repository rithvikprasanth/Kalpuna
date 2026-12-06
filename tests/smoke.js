// Quick smoke test for /api/ai (no real AI calls, no test framework).
// Run with: npm run smoke
import handler from '../api/ai.js';

// A fake request/response pair that looks like what Vercel and dev-server.js pass in.
async function call(method, body, env = {}, headers = {}) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(text) { this.body = text; },
    headersSent: false,
  };
  await handler({ method, body, headers }, res);
  process.env = saved;
  return { status: res.statusCode, json: JSON.parse(res.body) };
}

let failed = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + JSON.stringify(detail)}`);
  if (!cond) failed++;
}

const noKey = { OPENROUTER_API_KEY: undefined, AI_MOCK: undefined };

let r = await call('GET', null);
check('GET is rejected (405)', r.status === 405, r);

r = await call('POST', { action: 'chat', language: 'en', input: 'hi' }, noKey);
check('unknown action is rejected (400)', r.status === 400 && r.json.error === 'bad_request', r);

r = await call('POST', { action: 'explain', language: 'fr', input: 'hi' }, noKey);
check('unsupported language is rejected (400)', r.status === 400, r);

r = await call('POST', { action: 'explain', language: 'en', input: 'x'.repeat(4001) }, noKey);
check('input over 4000 chars is rejected (400)', r.status === 400 && /too long/.test(r.json.message), r);

r = await call('POST', { action: 'explain', language: 'en', input: '   ' }, noKey);
check('empty input is rejected (400)', r.status === 400, r);

r = await call('POST', '{not json', noKey);
check('invalid JSON is rejected (400)', r.status === 400, r);

r = await call('POST', { action: 'explain', language: 'en', input: 'Some page text' }, noKey);
check('missing key gives a friendly no_key error (500)', r.status === 500 && r.json.error === 'no_key', r);

// Swear words in a roadmap goal: English, Hinglish, other Indian languages, native script, disguised.
// A test "own key" so these calls skip the shared rate limits checked further down.
const goalStatus = async (goal) => call('POST', { action: 'roadmap', language: 'en', input: `Goal: ${goal}` }, { AI_MOCK: '1' }, { 'x-user-api-key': 'sk-or-v1-' + 'b'.repeat(30) });
for (const goal of ['learn fucking python', 'chutiya maths', 'bhosdike coding', 'punda physics', 'lanja', 'myre', 'मादरचोद', 'புண்டை', 'sh1t', 'f*ck python', 'a$$hole', 'puta madre']) {
  r = await goalStatus(goal);
  check(`rude goal "${goal}" is refused (400)`, r.status === 400 && /swear/.test(r.json.message), r);
}
for (const goal of ['Charles Dickens novels', 'Moby Dick', 'Class 10 maths', 'History of Rome 500 BC', 'Sunni and Shia history', 'Fukushima disaster', 'Wankel engine', 'Dengue fever', 'Assam tea', 'Shitake farming', 'Python 3.11!']) {
  r = await goalStatus(goal);
  check(`clean goal "${goal}" is allowed`, r.status === 200, r);
}

for (const action of ['roadmap', 'explain', 'quiz']) {
  r = await call('POST', { action, language: 'hi', input: 'Some text' }, { AI_MOCK: '1' });
  check(`mock ${action} returns ok`, r.status === 200 && r.json.ok && r.json.data, r);
}

// Server-side rate limit (shared key): the 9th request in a minute from one IP is refused.
const mock = { AI_MOCK: '1' };
const ask = { action: 'explain', language: 'en', input: 'Some text' };
const flood = { 'x-real-ip': '203.0.113.7' };
let last;
for (let i = 0; i < 9; i++) last = await call('POST', ask, mock, flood);
check('9th request/minute from one IP gets 429 + friendly message', last.status === 429 && last.json.error === 'too_many_requests', last);
r = await call('POST', ask, mock, { 'x-real-ip': '203.0.113.8' });
check('a different IP is not affected', r.status === 200, r);

// Bring-your-own-key: skips the shared limit, bad format is rejected.
const own = { 'x-real-ip': '203.0.113.7', 'x-user-api-key': 'sk-or-v1-' + 'a'.repeat(30) };
r = await call('POST', ask, mock, own);
check('own key skips the shared limit', r.status === 200, r);
r = await call('POST', ask, mock, { 'x-user-api-key': 'bad key with spaces' });
check('badly formatted own key is rejected (400)', r.status === 400, r);

// The prompt must ask for the chosen language right next to the page text (free models copy the English example otherwise).
const { buildMessages } = await import('../api/prompts.js');
const hi = buildMessages('explain', 'hi', 'Some page text');
check('Hindi prompt asks for Hindi in the system rule and next to the page text',
  /Hindi \(हिन्दी\)/.test(hi[0].content) && /Answer in Hindi/.test(hi.at(-1).content), hi.at(-1).content);
const en = buildMessages('quiz', 'en', 'Some page text');
check('English prompt has no extra language reminder', en.at(-1).content === 'Page text:\nSome page text', en.at(-1).content);

// Read aloud ("speak"): long text is rejected before any network call, and text is split
// into pieces the free speech service accepts (max 180 characters each).
r = await call('POST', { action: 'speak', language: 'ta', input: 'அ'.repeat(2001) }, noKey);
check('speak text over 2000 chars is rejected (400)', r.status === 400 && /too long/.test(r.json.message), r);
const { splitForSpeech } = await import('../api/ai.js');
const parts = splitForSpeech('முதல் வாக்கியம். ' + 'சொல் '.repeat(80) + '\nகடைசி வரி.');
check('speech text is split into pieces of at most 180 characters', parts.length > 2 && parts.every((p) => p.length <= 180) && parts.join(' ').includes('கடைசி வரி.'), parts.map((p) => p.length));

console.log(failed ? `\n${failed} check(s) failed` : '\nAll smoke checks passed');
process.exit(failed ? 1 : 0);
