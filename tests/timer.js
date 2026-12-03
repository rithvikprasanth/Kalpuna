// Timer test: runs the real Pomodoro engine (public/js/timer.js) in Node with a fake clock
// and tiny stand-ins for the browser parts it uses. Run with: npm run smoke

// ---- browser stand-ins ----
let now = 1_000_000;
Date.now = () => now; // the timer reads the clock only through Date.now()

const memory = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k) },
});
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { title: '' });

// IndexedDB with just what db.js needs here: get and put.
const stores = {};
const request = (result) => {
  const r = {};
  queueMicrotask(() => { r.result = result; r.onsuccess?.(); });
  return r;
};
const fakeDb = {
  objectStoreNames: { contains: () => true },
  transaction: (name) => ({
    objectStore: () => ({
      get: (key) => request(stores[name]?.get(key)),
      put: (value) => { (stores[name] ??= new Map()).set(value.id ?? value.key, value); return request(value); },
    }),
  }),
};
globalThis.indexedDB = { open: () => request(fakeDb) };

// ---- checks ----
let failed = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + JSON.stringify(detail)}`);
  if (!cond) failed++;
}

const timer = await import('../public/js/timer.js');
await timer.initTimer();
const MIN = 60000;

// Jump the clock to the end of the running phase and let the timer notice it.
async function finishPhase() {
  now = timer.getTimer().endsAt;
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise((r) => setTimeout(r, 0));
}

// Four focus sessions: short breaks after the first three, a long break after the fourth.
const phases = [];
for (let i = 1; i <= 4; i++) {
  timer.start();
  await finishPhase();
  phases.push(timer.getTimer().phase);
  if (i < 4) {
    timer.start();
    await finishPhase();
    if (timer.getTimer().phase !== 'focus') phases.push('not focus after a break');
  }
}
check('long break comes after the 4th focus session', phases.join(',') === 'short,short,short,long', phases);

const sessions = [...(stores.pomodoro_sessions?.values() || [])];
check('each focus session is saved once, 25 minutes, with a fixed id',
  sessions.length === 4 && sessions.every((s) => s.minutes === 25 && s.id === `focus-${s.startedAt}`), sessions);

// Finish the long break, then change the focus length 5 minutes into a session:
// 25 -> 30 minutes keeps the 5 minutes already done, so 25 minutes are left.
timer.start();
await finishPhase();
timer.start();
now += 5 * MIN;
const value = { ...timer.getTimer().settings, focus: 30 };
window.dispatchEvent(new CustomEvent('settings-changed', { detail: { key: 'pomodoro', value } }));
check('changing the focus length mid-session keeps the time already done', timer.remainingMs() === 25 * MIN, timer.remainingMs() / MIN);

// A focus block sets its own length.
timer.startFocusFor(null, null, 'block-1', 50);
check('a focus block runs for its own length (50 min)', timer.getTimer().remaining === 50 * MIN, timer.getTimer().remaining / MIN);

console.log(failed ? `\n${failed} timer check(s) failed` : '\nAll timer checks passed');
process.exit(failed ? 1 : 0);
