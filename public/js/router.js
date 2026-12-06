// router.js: plain hash routing (#/dashboard, #/roadmap, #/viewer/<id>?page=3 ...).
// Each page module exports render(container, { param, query }) and may return a cleanup function.

let routes = {};
let container = null;
let cleanup = null;
let onChange = () => {};
let shown = '';        // "name/param" of the page on screen (to tell a real page change from a redraw)
let renderId = 0;      // the newest render wins if the user taps quickly through pages
let enterTimer = null;

const LEAVE_MS = 120;  // old page fades out (styles.css .main.is-leaving)
const ENTER_MS = 900;  // long enough for the last card's rise-in to finish
const STAGGER_MAX = 8; // cards after the 8th rise in together

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Number the page header and cards in reading order so they rise in one after another (--i).
function numberCards() {
  container.querySelectorAll('.page-header, .card:not(.week .card), .week, .empty, .viewer-main, .viewer-side, .toolbar-row').forEach((el, i) => {
    el.style.setProperty('--i', Math.min(i, STAGGER_MAX));
  });
}

function playEnter() {
  numberCards();
  container.classList.remove('is-entering');
  void container.offsetWidth; // restart the CSS animations
  container.classList.add('is-entering');
  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => container.classList.remove('is-entering'), ENTER_MS);
}

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const [name = '', param = ''] = pathPart.split('/');
  // A broken % in the URL (like #/viewer/%E0%A4%A) makes decodeURIComponent throw: keep the raw text then.
  let decoded = param;
  try { decoded = decodeURIComponent(param); } catch { /* use the raw text */ }
  return { name: name || 'dashboard', param: decoded, query: new URLSearchParams(queryPart) };
}

// animate: false for refresh() (same page, new data), so a redraw never replays the entrance.
// keepPlace: true for refresh(), so ticking a box doesn't jump the page back to the top.
async function render({ animate = true, keepPlace = false } = {}) {
  const { name, param, query } = parseHash();
  const page = routes[name];
  if (!page) {
    location.hash = '#/dashboard';
    return;
  }
  const id = ++renderId;
  const key = `${name}/${param}`;
  const isNewPage = animate && key !== shown && !calmMotion();
  onChange(name); // highlight the nav item straight away, before the fade
  // Fade the old page out first (skipped on the very first load and for "reduce motion").
  if (isNewPage && container.childElementCount) {
    container.classList.add('is-leaving');
    await wait(LEAVE_MS);
    if (id !== renderId) return; // a newer tap already took over
  }
  shown = key;
  if (typeof cleanup === 'function') {
    try {
      cleanup();
    } catch (err) {
      console.error(err);
    }
  }
  cleanup = null;
  const place = keepPlace && { box: container.scrollTop, win: window.scrollY, focusId: document.activeElement?.id };
  container.innerHTML = '';
  container.scrollTop = 0;
  window.scrollTo(0, 0);
  container.classList.remove('is-leaving');
  // Start the entrance as soon as the first markup (often a loading skeleton) is in, so the
  // page never sits blank; cards drawn later in the same entrance window rise in too.
  if (isNewPage) queueMicrotask(playEnter);
  try {
    cleanup = await page.render(container, { param, query });
  } catch (err) {
    console.error(err);
    container.innerHTML = `<div class="page"><div class="alert alert-error" role="alert">Something went wrong while loading this page. Try reloading. (${String(err.message).replace(/</g, '&lt;')})</div></div>`;
  }
  if (id !== renderId) return;
  // Number the final cards too (they replaced the skeleton), keeping the entrance running.
  if (isNewPage && container.classList.contains('is-entering')) numberCards();
  if (place) {
    container.scrollTop = place.box;
    window.scrollTo(0, place.win);
    // Give focus back to the same control (e.g. the checkbox just ticked), without scrolling.
    const again = place.focusId && document.getElementById(place.focusId);
    if (again) { again.focus({ preventScroll: true }); return; }
  }
  // Move focus to the page heading for screen-reader and keyboard users.
  const heading = container.querySelector('h1');
  if (heading) {
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

export function startRouter(target, routeTable, changed) {
  container = target;
  routes = routeTable;
  onChange = changed || onChange;
  window.addEventListener('hashchange', () => render());
  render();
}

export function navigate(hash) {
  if (location.hash === hash) render({ animate: false });
  else location.hash = hash;
}

// Re-render the current page (after data changes): no entrance animation.
export function refresh() {
  render({ animate: false, keepPlace: true });
}
