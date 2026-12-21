// Dashboard: overall progress, focus stats, streak, per-week and per-material progress,
// weekly focus chart, upcoming focus blocks and quiz average.
import { getAll, getAllByIndex, get } from '../db.js';
import { getActivePath, pathProgress } from '../progress.js';
import { barChart, focusMinutesByDay, studyActivity, focusUnit, focusEmptyState, startOfWeek, addDays } from '../charts.js';
import { icon } from '../icons.js';
import { esc, ring, progressBar, emptyState, formatMinutes, dateKey, clampPct, skeleton, $ } from '../ui.js';
import { hasDemo, demoButtons } from '../demo.js';
import { reviewQueue, openReview } from '../review.js';
import { parseDay, daysBetween, planWeek, overdueTopics } from '../plan.js';
import { refresh } from '../router.js';

export async function render(root) {
  root.innerHTML = `<div class="page">${header()}<div class="grid-3"><div class="card">${skeleton(4)}</div><div class="card">${skeleton(4)}</div><div class="card">${skeleton(4)}</div></div></div>`;

  const path = await getActivePath();
  const prog = path ? await pathProgress(path.id) : null;
  const byDay = await focusMinutesByDay();
  const today = dateKey();
  const weekStart = startOfWeek();
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayMinutes = weekDays.map((d) => byDay[dateKey(d)] || 0);
  const weekMinutes = dayMinutes.reduce((sum, m) => sum + m, 0);
  const focus = focusUnit(dayMinutes); // the chart axis and its badge use the same unit
  const activity = await studyActivity();
  const streak = studyStreak(activity);
  const quizzes = await getAll('quiz_attempts');
  const quizAvg = quizzes.length ? (quizzes.reduce((s, q) => s + q.score / q.total, 0) / quizzes.length) * 100 : null;
  const upcoming = await upcomingBlocks();
  const review = await reviewQueue();
  const examDays = path?.examDate ? daysBetween(Date.now(), parseDay(path.examDate)) : null;
  const behind = prog ? overdueTopics(prog.topics, planWeek(path.createdAt)).length : 0;

  // [icon, label, short label (used when the cards are narrow), value, small line under the value]
  const stats = [
    ['clock', 'Focus today', 'Today', formatMinutes(byDay[today] || 0), 'From Pomodoro sessions'],
    ['timer', 'Focus this week', 'This week', formatMinutes(weekMinutes), 'Monday to Sunday'],
    ['flame', 'Study streak', 'Streak', `${streak} ${streak === 1 ? 'day' : 'days'}`, streak ? 'Days in a row with study' : 'Study today to start one'],
    ['quiz', 'Quiz average', 'Quiz avg', quizAvg === null ? 'n/a' : `${Math.round(quizAvg)}%`, `${quizzes.length} quiz${quizzes.length === 1 ? '' : 'zes'} taken`],
    ['file', 'Pages read', 'Pages read', String(prog ? await pagesRead(prog.materials) : 0), prog ? `${prog.materials.length} PDF${prog.materials.length === 1 ? '' : 's'} in this roadmap` : 'Upload PDFs to track'],
  ];

  const demo = await hasDemo();

  root.innerHTML = `<div class="page">
    ${header(path)}
    ${demo ? `<div class="alert demo-banner" role="status">${icon('info')}<p class="grow">You're exploring demo data: a sample Physics plan, part done. Your own roadmaps are never touched.</p>
      <button class="btn btn-secondary btn-sm" type="button" data-clear-demo>${icon('trash')}Clear demo data</button></div>` : ''}
    <div class="stack-lg">
      <div class="dash-hero">
        <section class="card dash-ring-card" aria-label="Overall progress">
          ${ring({ size: 180, stroke: 14, percent: prog?.overall || 0, label: `Overall progress ${clampPct(prog?.overall || 0)} percent`, center: `<div class="ring-value">${clampPct(prog?.overall || 0)}%</div><div class="xs muted">overall</div>` })}
          ${path
            ? `<div class="stack-sm"><p class="small strong">${esc(path.title)}</p><p class="xs muted">${prog.topics.filter((t) => t.done).length} of ${prog.topics.length} topics checked</p>
                ${examDays === null ? '' : `<span class="badge ${examDays >= 0 && examDays <= 7 ? 'badge-warning' : 'badge-accent'}">${icon('calendar')}${examLabel(examDays)}</span>`}
                ${behind ? `<a class="small" href="#/roadmap">${behind} topic${behind === 1 ? '' : 's'} behind. Catch up</a>` : ''}</div>`
            : `<div class="stack-sm"><a class="btn btn-primary btn-sm" href="#/roadmap">${icon('plus')}Create a roadmap</a>
                <button class="btn btn-ghost btn-sm" type="button" data-load-demo>${icon('sparkles')}Explore with demo data</button></div>`}
        </section>
        <div class="grid-3">
          ${stats.map(([ic, label, short, value, sub]) => `<div class="card card-tight stat">
            <span class="stat-label"><span class="icon-chip">${icon(ic)}</span><span class="stat-label-text" title="${label}"><span class="label-full">${label}</span><span class="label-short">${short}</span></span></span>
            <span class="stat-value">${esc(value)}</span>
            <span class="stat-sub">${esc(sub)}</span>
          </div>`).join('')}
          <div class="card card-tight stat">
            <span class="stat-label"><span class="icon-chip">${icon('reset')}</span><span class="stat-label-text" title="To review"><span class="label-full">To review</span><span class="label-short">Review</span></span></span>
            <span class="stat-value">${review.due.length ? `${review.due.length} due` : 'All clear'}</span>
            ${review.due.length
              ? `<button class="btn btn-primary btn-sm stat-action" type="button" data-review>Review now</button>`
              : `<span class="stat-sub">${review.total ? `Next on ${new Date(review.nextAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}` : 'Missed quiz questions come back here'}</span>`}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><h2>Progress by week</h2>${path ? `<a class="small" href="#/roadmap">Open roadmap</a>` : ''}</div>
          ${prog && prog.weeks.length
            ? `<div class="week-bars">${prog.weeks.map((w) => progressBar({ label: `Week ${w.week}: ${w.title}`, percent: w.percent })).join('')}</div>`
            : emptyState({ iconName: 'map', title: 'No roadmap yet', text: 'Create a roadmap to see your weekly progress here.' })}
        </section>
        <section class="card">
          <div class="card-header"><h2>Focus time this week</h2>${weekMinutes ? `<span class="badge badge-accent">${focus.format(weekMinutes)}</span>` : ''}</div>
          ${weekMinutes ? '<div class="chart-box"><canvas id="dash-chart"></canvas></div>' : focusEmptyState()}
        </section>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-header"><h2>Study material</h2><a class="small" href="#/materials">All material</a></div>
          ${prog && prog.materials.length
            ? `<div class="stack">${prog.materials.map((m) => `<a class="material-link" href="#/viewer/${m.id}">${progressBar({ label: m.name, percent: prog.materialPct.get(m.id), small: true })}</a>`).join('')}</div>`
            : emptyState({ iconName: 'book', title: 'No PDFs yet', text: 'Upload a PDF to a topic and your reading progress shows here.' })}
        </section>
        <section class="card">
          <div class="card-header"><h2>Upcoming focus blocks</h2><a class="small" href="#/blocks">Plan blocks</a></div>
          ${upcoming.length
            ? `<ul class="list">${upcoming.map((b) => `<li class="list-item">
                <span class="badge badge-accent">${icon('calendar')}${esc(b.when)}</span>
                <span class="grow small">${esc(b.topic)}</span>
                <span class="xs muted nowrap">${b.duration} min</span>
              </li>`).join('')}</ul>`
            : emptyState({ iconName: 'calendar', title: 'Nothing planned', text: 'Plan focus blocks to build a steady study routine.' })}
        </section>
      </div>

      ${calendar(activity)}
    </div>
  </div>`;

  const page = root.firstElementChild;
  page.addEventListener('click', async (e) => {
    demoButtons(e);
    if (e.target.closest('[data-review]')) {
      await openReview(review.due);
      refresh();
    }
  });
  // Show the latest weeks of the calendar first when it has to scroll (phones).
  const scroller = $('.heatmap-scroll', page);
  if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  const labels = weekDays.map((d) => d.toLocaleDateString([], { weekday: 'short' }));
  const draw = () => (weekMinutes ? barChart($('#dash-chart', page), labels, focus.values, { ...focus, today: weekDays.findIndex((d) => d.toDateString() === new Date().toDateString()), label: 'Focus time this week' }) : null);
  let chart = draw();

  // Redraw the chart in the new colors when the theme changes.
  const onTheme = () => {
    chart?.destroy();
    chart = draw();
  };
  window.addEventListener('theme-changed', onTheme);
  return () => {
    chart?.destroy();
    window.removeEventListener('theme-changed', onTheme);
  };
}

function header(path) {
  const today = new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  return `<header class="page-header">
    <div><h1>${today}</h1><p>${path ? `Active roadmap: ${esc(path.title)}` : 'Welcome to Kalpuna. Start by creating a roadmap.'}</p></div>
    <div class="page-actions">
      <a class="btn btn-secondary" href="#/materials">${icon('book')}Read</a>
      <a class="btn btn-primary" href="#/pomodoro">${icon('play')}Start focusing</a>
    </div>
  </header>`;
}

// Days in a row (ending today, or yesterday if today has no study yet) with study activity:
// a focus session or a page read.
function studyStreak(activity) {
  const studied = (d) => activity[dateKey(d)]?.minutes > 0 || activity[dateKey(d)]?.pages > 0;
  let streak = 0;
  let d = new Date();
  if (!studied(d)) d = addDays(d, -1);
  while (studied(d)) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}

function examLabel(days) {
  if (days === 0) return 'Exam today';
  if (days < 0) return `Exam was ${-days} day${days === -1 ? '' : 's'} ago`;
  return `Exam in ${days} day${days === 1 ? '' : 's'}`;
}

// A year of study days as squares, one column per week (Monday on top), like a contribution graph.
// Plain CSS grid, not chart.js: chart.js has no calendar chart without an extra plugin.
function calendar(activity) {
  const today = new Date();
  const first = addDays(startOfWeek(today), -52 * 7);
  const level = ({ minutes, pages }) => (minutes >= 100 ? 4 : minutes >= 50 ? 3 : minutes >= 25 ? 2 : minutes || pages ? 1 : 0);
  const cells = [];
  let studyDays = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    const a = activity[dateKey(d)] || { minutes: 0, pages: 0 };
    if (a.minutes || a.pages) studyDays++;
    const when = d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const what = a.minutes || a.pages ? [a.minutes ? formatMinutes(a.minutes) : '', a.pages ? `${a.pages} page${a.pages === 1 ? '' : 's'} read` : ''].filter(Boolean).join(', ') : 'no study';
    cells.push(`<span class="hm-cell hm-${level(a)}" title="${when}: ${what}"></span>`);
  }
  const summary = `${studyDays} study day${studyDays === 1 ? '' : 's'} in the last year`;
  return `<section class="card">
    <div class="card-header"><h2>Study calendar</h2><span class="small muted">${summary}</span></div>
    <div class="heatmap-scroll"><div class="heatmap" role="img" aria-label="Study calendar: ${summary}. Darker squares mean more focus time.">${cells.join('')}</div></div>
    <div class="heatmap-legend xs muted" aria-hidden="true">Less ${[0, 1, 2, 3, 4].map((n) => `<span class="hm-cell hm-${n}"></span>`).join('')} More</div>
  </section>`;
}

async function pagesRead(materials) {
  let count = 0;
  for (const m of materials) count += (await getAllByIndex('page_progress', 'materialId', m.id)).filter((r) => r.completed).length;
  return count;
}

async function upcomingBlocks() {
  // Planned blocks that have not ended yet.
  const blocks = (await getAll('focus_blocks'))
    .filter((b) => b.status === 'planned' && new Date(`${b.date}T${b.start}`).getTime() + b.duration * 60000 >= Date.now())
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))
    .slice(0, 5);
  return Promise.all(
    blocks.map(async (b) => {
      const topic = b.topicId ? await get('topics', b.topicId) : null;
      const day = b.date === dateKey() ? 'Today' : new Date(`${b.date}T00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
      return { when: `${day} ${b.start}`, topic: topic?.title || 'Free study', duration: b.duration };
    })
  );
}
