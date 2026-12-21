// charts.js: one helper for every chart (chart.js from /vendor, loaded as window.Chart).
// Colors come from the CSS tokens so charts follow the light/dark theme.
import { dateKey, emptyState } from './ui.js';
import { getAll } from './db.js';
import { icon } from './icons.js';

function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Single-series bar chart (thin bars, rounded ends, quiet grid, hover tooltip).
 * Returns the Chart instance (call .destroy() when leaving the page).
 */
export function barChart(canvas, labels, values, { unit = 'h', unitName = 'hours', label = 'Focus hours', today = -1 } = {}) {
  if (!window.Chart) {
    canvas.replaceWith(Object.assign(document.createElement('p'), { className: 'small muted', textContent: 'Chart could not load.' }));
    return null;
  }
  // Text alternative for screen readers.
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${label}: ` + labels.map((l, i) => `${l} ${values[i]} ${unit}`).join(', '));

  const text = token('--text-muted');
  const grid = token('--border');
  const font = { family: token('--font') }; // follows the "easy-to-read font" setting too
  return new window.Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label,
          data: values,
          backgroundColor: values.map((_, i) => token(i === today ? '--brand' : '--text-muted')), // today in blue, other days grey
          hoverBackgroundColor: token('--brand-hover'),
          borderRadius: { topLeft: 4, topRight: 4 },
          borderSkipped: 'bottom',
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 250 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: token('--surface'),
          titleColor: token('--text'),
          bodyColor: token('--text'),
          borderColor: token('--border-strong'),
          borderWidth: 1,
          padding: 8,
          displayColors: false,
          callbacks: { label: (ctx) => `${ctx.parsed.y} ${unit}` },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { color: grid }, ticks: { color: text, font } },
        y: {
          beginAtZero: true,
          grid: { color: grid },
          border: { display: false },
          // The axis names its unit, so "25" can't be read as hours when it means minutes.
          title: { display: true, text: unitName, color: text, font },
          ticks: { color: text, font, precision: unit === 'h' ? 1 : 0, maxTicksLimit: 5 },
        },
      },
    },
  });
}

// Pick one unit for a focus chart and its badge: minutes normally, hours once any day
// reaches 2 hours (so the axis never shows long numbers like 240).
export function focusUnit(minutesPerDay) {
  const hours = Math.max(0, ...minutesPerDay) >= 120;
  const toUnit = (min) => (hours ? Math.round((min / 60) * 10) / 10 : Math.round(min));
  return {
    unit: hours ? 'h' : 'min',
    unitName: hours ? 'hours' : 'minutes',
    values: minutesPerDay.map(toUnit),
    format: (min) => `${toUnit(min)} ${hours ? 'h' : 'min'}`,
  };
}

// Shown instead of empty chart axes when there is no focus time yet.
export function focusEmptyState() {
  return emptyState({
    iconName: 'timer',
    title: 'No focus time yet',
    text: 'Your focus time will show up here.',
    action: `<a class="btn btn-secondary btn-sm" href="#/pomodoro">${icon('play')}Start focusing</a>`,
  });
}

// Focus minutes per local day: { 'YYYY-MM-DD': minutes }
export async function focusMinutesByDay() {
  const sessions = await getAll('pomodoro_sessions');
  const byDay = {};
  sessions.forEach((s) => {
    const d = dateKey(s.startedAt);
    byDay[d] = (byDay[d] || 0) + (s.minutes || 0);
  });
  return byDay;
}

// Study per local day, from focus sessions and pages read: { 'YYYY-MM-DD': { minutes, pages } }.
// Used by the streak and the study calendar.
export async function studyActivity() {
  const days = {};
  const day = (key) => (days[key] ||= { minutes: 0, pages: 0 });
  Object.entries(await focusMinutesByDay()).forEach(([key, minutes]) => (day(key).minutes += minutes));
  (await getAll('page_progress')).filter((r) => r.completed).forEach((r) => day(dateKey(r.visitedAt)).pages++);
  return days;
}

// Monday of the week that contains `date`.
export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
