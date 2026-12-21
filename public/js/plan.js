// plan.js: the date rules behind spaced review and "catch up", as plain functions.
// No DOM and no database here, so tests/plan.js can check them in Node.

// A missed quiz question comes back after 1 day, then 3, then 7. Right on the 7-day review: done.
export const REVIEW_DAYS = [1, 3, 7];

// Local midnight of the day `days` after `ms` (setDate, not "+ 86400000", so clock changes don't shift it).
export function dayAfter(ms, days = 0) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

// "YYYY-MM-DD" -> local midnight. Plain new Date("2026-12-24") would be UTC midnight (5:30 am in India).
export const parseDay = (s) => new Date(`${s}T00:00`).getTime();

// Whole days from a to b, counted on the calendar.
export const daysBetween = (a, b) => Math.round((dayAfter(b) - dayAfter(a)) / 86400000);

// A question the student just got wrong: due again tomorrow.
export function missedQuestion(q, now = Date.now()) {
  return { question: q.question, options: q.options, correct: q.correct, explanation: q.explanation || '', step: 0, dueAt: dayAfter(now, REVIEW_DAYS[0]) };
}

// After answering a review question. Returns the updated question, or null when it is learned.
export function afterReview(item, right, now = Date.now()) {
  if (!right) return { ...item, step: 0, dueAt: dayAfter(now, REVIEW_DAYS[0]) };
  const step = item.step + 1;
  return step >= REVIEW_DAYS.length ? null : { ...item, step, dueAt: dayAfter(now, REVIEW_DAYS[step]) };
}

// Which week of the plan a date falls in (week 1 starts on the day the roadmap was made).
export const planWeek = (startMs, ms = Date.now()) => Math.floor(daysBetween(startMs, ms) / 7) + 1;

// Topics from earlier weeks that are not done yet.
export const overdueTopics = (topics, currentWeek) => topics.filter((t) => !t.done && t.week < currentWeek);

// Spread every unfinished topic evenly over weeks fromWeek..toWeek, keeping their order.
// Finished topics stay where they are. Each moved week is named after the weeks its topics came from.
// Returns { topics: the topics that changed, weekInfo: the new week titles }.
export function catchUp(topics, weekInfo, fromWeek, toWeek) {
  const todo = topics.filter((t) => !t.done).sort((a, b) => a.week - b.week || a.order - b.order);
  const weeks = toWeek - fromWeek + 1;
  if (!todo.length || weeks < 1) return { topics: [], weekInfo };
  const titleOf = (n) => weekInfo.find((w) => w.week === n)?.title || `Week ${n}`;
  const moved = todo.map((t, i) => ({ ...t, week: fromWeek + Math.floor((i * weeks) / todo.length), order: i, fromTitle: titleOf(t.week) }));

  const info = weekInfo.filter((w) => w.week < fromWeek);
  for (let n = fromWeek; n <= toWeek; n++) {
    const titles = [...new Set(moved.filter((t) => t.week === n).map((t) => t.fromTitle))];
    const kept = topics.some((t) => t.done && t.week === n);
    if (titles.length || kept) info.push({ week: n, title: titles.length ? titles.join(' and ') : titleOf(n), focus: '' });
  }
  // Weeks after toWeek keep only their finished topics, so keep their old titles.
  info.push(...weekInfo.filter((w) => w.week > toWeek));
  return { topics: moved.map(({ fromTitle, ...t }) => t), weekInfo: info };
}
