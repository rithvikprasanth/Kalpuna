// app.js: starts the app. Builds the sidebar, starts the Pomodoro engine and the router.
import { icon } from './icons.js';
import { startRouter } from './router.js';
import { initTimer, subscribe } from './timer.js';
import { getTheme, setTheme, themeOrigin, applyA11y, followThemeSchedule } from './settings.js';
import { aiRequestsLeft, DAILY_LIMIT, hasOwnKey } from './ai-client.js';
import { openDB } from './db.js';
import { formatClock, toast, $ } from './ui.js';

import * as dashboard from './pages/dashboard.js';
import * as roadmap from './pages/roadmap.js';
import * as pomodoro from './pages/pomodoro.js';
import * as blocks from './pages/blocks.js';
import * as materials from './pages/materials.js';
import * as viewer from './pages/viewer.js';
import * as settings from './pages/settings.js';

// [route, full label, short label (phone tab bar), icon]
const NAV = [
  ['dashboard', 'Dashboard', 'Home', 'dashboard'],
  ['roadmap', 'Roadmap', 'Roadmap', 'map'],
  ['pomodoro', 'Pomodoro', 'Timer', 'timer'],
  ['blocks', 'Focus Blocks', 'Blocks', 'calendar'],
  ['materials', 'Study Material', 'Study', 'book'],
  ['settings', 'Settings', 'Settings', 'settings'],
];

function renderNav() {
  $('#brand-mark').innerHTML = icon('logo');
  // Both labels are rendered and CSS shows one: the full label on laptops, the short one on phones.
  // No aria-label: the visible word IS the accessible name, so a voice-control user can say
  // "click Home" on a phone (WCAG 2.5.3, label in name). On the tablet icon rail the full label
  // is hidden visually but kept for screen readers (see styles.css).
  $('#nav').innerHTML = NAV.map(
    ([route, label, short, ic]) =>
      `<a class="nav-link" href="#/${route}" data-route="${route}">${icon(ic)}<span class="nav-full">${label}</span><span class="nav-short">${short}</span></a>`
  ).join('');
}

// The theme button sits in each page's header, next to that page's buttons (on the Dashboard,
// right beside "Read"). Pages redraw their own header, so we watch #main and add the button
// back whenever a header appears without one. The PDF viewer has a toolbar instead of a header.
// On phones the header copy is hidden and the one in the top bar (index.html) is used.
function ensureHeaderToggle() {
  const main = $('#main');
  const header = main.querySelector('.page-header');
  const host = header || main.querySelector('.viewer-toolbar');
  if (!host || host.querySelector('.theme-toggle')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-secondary btn-icon theme-toggle theme-toggle-header';
  if (header) {
    let actions = header.querySelector('.page-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'page-actions';
      header.append(actions);
    }
    actions.prepend(btn);
  } else {
    host.append(btn);
  }
  renderThemeButton();
}

function highlightNav(name) {
  const active = name === 'viewer' ? 'materials' : name;
  document.querySelectorAll('.nav-link').forEach((a) => {
    if (a.dataset.route === active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

// Icon-only button, so the name comes from aria-label (and title shows it on hover).
function renderThemeButton() {
  const dark = getTheme() === 'dark';
  const name = `Switch to ${dark ? 'light' : 'dark'} theme`;
  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.innerHTML = icon(dark ? 'sun' : 'moon');
    btn.setAttribute('aria-label', name);
    btn.title = name;
  });
}

async function renderQuota() {
  if (hasOwnKey()) { $('#ai-quota').textContent = 'Using your own AI key'; return; }
  const left = await aiRequestsLeft();
  $('#ai-quota').innerHTML = `${left} of ${DAILY_LIMIT} AI requests left today`;
}

// Small timer in the sidebar, visible while a session is running or paused.
// Small timer at the bottom of the sidebar. Always visible, so a change to the
// Pomodoro lengths (from any page) shows up straight away.
function renderMiniTimer(t) {
  const el = $('#mini-timer');
  el.hidden = false;
  const state = t.status === 'paused' ? ' (paused)' : t.status === 'idle' ? ' (ready)' : '';
  el.className = `mini-timer phase-${t.phase}`;
  el.innerHTML = `<span class="mini-timer-icon">${icon(t.status === 'running' ? 'timer' : t.status === 'paused' ? 'pause' : 'play')}</span>
    <span class="grow">${t.label}${state}</span>
    <span class="time">${formatClock(t.remaining)}</span>`;
  // Starts with the visible text ("Focus (ready) 25:00") so voice control can match it (WCAG 2.5.3).
  el.setAttribute('aria-label', `${t.label}${state} ${formatClock(t.remaining)}, open Pomodoro`);
}

async function main() {
  try {
    await openDB();
  } catch (err) {
    $('#main').innerHTML = `<div class="page"><div class="alert alert-error" role="alert">LearnPath could not open its storage (IndexedDB). Private browsing mode can block it. Please use a normal window.</div></div>`;
    return;
  }

  renderNav();
  renderThemeButton();
  await applyA11y();
  // One click handler for every theme button (header, viewer toolbar, phone top bar).
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-toggle');
    if (btn) setTheme(getTheme() === 'dark' ? 'light' : 'dark', themeOrigin(e, btn));
  });
  window.addEventListener('theme-changed', renderThemeButton);
  new MutationObserver(ensureHeaderToggle).observe($('#main'), { childList: true, subtree: true });
  // Light by day, dark after 8:30 pm: check every minute and when the tab comes back into view.
  setInterval(followThemeSchedule, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) followThemeSchedule(); });

  await initTimer();
  let lastStatus = '';
  subscribe((t) => {
    // Only redraw the sidebar timer when something visible changed.
    const key = `${t.status}|${t.phase}|${Math.ceil(t.remaining / 1000)}`;
    if (key !== lastStatus) {
      lastStatus = key;
      renderMiniTimer(t);
    }
  });
  window.addEventListener('pomodoro-phase-end', (e) => {
    const { finished, next, natural } = e.detail;
    if (!natural) return;
    if (finished === 'focus') toast(`Great work! Focus session logged. Next: ${next === 'long' ? 'long break' : 'short break'}.`, 'success');
    else toast('Break is over. Ready for the next focus session?', 'info');
  });

  renderQuota();
  window.addEventListener('ai-usage-changed', renderQuota);
  window.addEventListener('settings-changed', (e) => {
    if (e.detail.key === 'a11y') applyA11y();
    if (e.detail.key === 'aiUsage') renderQuota();
  });

  startRouter($('#main'), { dashboard, roadmap, pomodoro, blocks, materials, viewer, settings }, highlightNav);
  registerServiceWorker();
}

// Lets the app be installed ("Add to home screen") and open without internet (see sw.js).
// Registered after the page has loaded so it never slows down the first paint.
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Offline support is off:', err.message));
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

main();
