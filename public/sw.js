// sw.js: the service worker that lets LearnPath be installed and open without internet.
//
// How it works (plain words):
// - On install it saves a copy of the app's own files (the "app shell") in the browser cache.
// - Every later request for one of our files tries the network first, so you always get the
//   newest version when you are online, and saves that fresh copy.
// - If the network fails (offline, or no answer within 4 seconds) it serves the saved copy.
// - The AI (/api/...) is never cached here: it needs the internet, and its answers are already
//   saved in IndexedDB by the app itself. Your study data never goes through this file.
//
// Bump VERSION when the list below changes, so old caches are cleaned up.
const VERSION = 'v1';
const CACHE = `learnpath-${VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;

const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/js/ai-client.js',
  '/js/app.js',
  '/js/charts.js',
  '/js/db.js',
  '/js/icons.js',
  '/js/pdf-loader.js',
  '/js/progress.js',
  '/js/router.js',
  '/js/settings.js',
  '/js/speech.js',
  '/js/theme-init.js',
  '/js/timer.js',
  '/js/ui.js',
  '/js/pages/blocks.js',
  '/js/pages/dashboard.js',
  '/js/pages/materials.js',
  '/js/pages/pomodoro.js',
  '/js/pages/roadmap.js',
  '/js/pages/settings.js',
  '/js/pages/viewer.js',
  '/vendor/chart.umd.min.js',
  '/vendor/pdf.min.mjs',
  '/vendor/pdf.worker.min.mjs',
  '/vendor/fonts/atkinson-400.woff2',
  '/vendor/fonts/atkinson-700.woff2',
  '/vendor/fonts/hanken-500.woff2',
  '/vendor/fonts/hanken-600.woff2',
  '/vendor/fonts/newsreader-400.woff2',
  '/vendor/fonts/newsreader-400-italic.woff2',
  '/vendor/fonts/newsreader-500.woff2',
  '/vendor/fonts/plex-mono-400.woff2',
  '/vendor/fonts/plex-mono-500.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

// Remove caches from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('learnpath-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Only our own files, only reads, never the AI function.
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await withTimeout(fetch(req), NETWORK_TIMEOUT_MS);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const saved = await cache.match(req, { ignoreSearch: true });
    if (saved) return saved;
    // Opening the app offline: any page address falls back to the saved app shell.
    if (req.mode === 'navigate') return (await cache.match('/index.html')) || Response.error();
    return Response.error();
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}
