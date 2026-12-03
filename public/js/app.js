// app.js: starts the app. Builds the sidebar, starts the Pomodoro engine and the router.
import { icon } from './icons.js';
import { startRouter } from './router.js';
import { initTimer, subscribe } from './timer.js';
import { getTheme, setTheme, themeOrigin, applyA11y } from './settings.js';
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

function highlightNav(name) {
  const active = name === 'viewer' ? 'materials' : name;
  document.querySelectorAll('.nav-link').forEach((a) => {
    if (a.dataset.route === active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function renderThemeButton() {
  const dark = getTheme() === 'dark';
  const btn = $('#theme-toggle');
  btn.innerHTML = `${icon(dark ? 'sun' : 'moon')}<span>${dark ? 'Light' : 'Dark'} theme</span>`;
  btn.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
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
  $('#theme-toggle').addEventListener('click', (e) =>
    setTheme(getTheme() === 'dark' ? 'light' : 'dark', themeOrigin(e, e.currentTarget))
  );
  window.addEventListener('theme-changed', renderThemeButton);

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
}

main();
