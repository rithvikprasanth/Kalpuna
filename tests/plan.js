// Checks for the spaced-review and catch-up rules in public/js/plan.js. Run with: npm run smoke
import { missedQuestion, afterReview, dayAfter, parseDay, planWeek, overdueTopics, catchUp } from '../public/js/plan.js';

let failed = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + JSON.stringify(detail)}`);
  if (!cond) failed++;
}

const now = new Date(2026, 11, 21, 15, 30).getTime(); // 21 Dec 2026, 3:30 pm local
const q = { question: 'What is 2 + 2?', options: ['3', '4', '5', '6'], correct: 1, explanation: 'Basic sums.' };

// Spaced review: wrong -> 1 day, then right -> 3 days, right -> 7 days, right -> learned.
let item = missedQuestion(q, now);
check('a missed question is due tomorrow at midnight', item.dueAt === new Date(2026, 11, 22).getTime() && item.step === 0, item);
item = afterReview(item, true, now);
check('right once: back in 3 days', item.dueAt === dayAfter(now, 3) && item.step === 1, item);
item = afterReview(item, true, now);
check('right twice: back in 7 days', item.dueAt === dayAfter(now, 7) && item.step === 2, item);
check('right on the 7-day review: learned (removed)', afterReview(item, true, now) === null);
check('wrong at any step: back to tomorrow', afterReview(item, false, now).step === 0 && afterReview(item, false, now).dueAt === dayAfter(now, 1));

// Dates
check('"YYYY-MM-DD" is read as local midnight', parseDay('2026-12-24') === new Date(2026, 11, 24).getTime());
const start = new Date(2026, 11, 1, 22, 0).getTime();
check('day 1 to day 7 is week 1, day 8 is week 2', planWeek(start, new Date(2026, 11, 7, 23).getTime()) === 1 && planWeek(start, new Date(2026, 11, 8, 1).getTime()) === 2);

// Catch up: week 1 done, weeks 1-2 have unfinished topics, today is week 3, plan ends in week 4.
const topics = [
  { id: 'a', week: 1, order: 0, done: true },
  { id: 'b', week: 1, order: 1, done: false },
  { id: 'c', week: 2, order: 0, done: false },
  { id: 'd', week: 2, order: 1, done: false },
  { id: 'e', week: 3, order: 0, done: false },
  { id: 'f', week: 4, order: 0, done: false },
];
const weekInfo = [1, 2, 3, 4].map((n) => ({ week: n, title: `Title ${n}`, focus: 'x' }));
check('topics from earlier weeks that are not done count as overdue', overdueTopics(topics, 3).map((t) => t.id).join() === 'b,c,d');

const plan = catchUp(topics, weekInfo, 3, 4);
const weekOf = Object.fromEntries(plan.topics.map((t) => [t.id, t.week]));
check('unfinished topics are spread evenly over the weeks left, in order', JSON.stringify(weekOf) === JSON.stringify({ b: 3, c: 3, d: 3, e: 4, f: 4 }), weekOf);
check('finished topics are not moved', !plan.topics.some((t) => t.id === 'a'));
check('moved weeks are named after where their topics came from', plan.weekInfo.find((w) => w.week === 3)?.title === 'Title 1 and Title 2', plan.weekInfo);
check('earlier weeks keep their titles', plan.weekInfo.find((w) => w.week === 1)?.title === 'Title 1');
check('an exam date already past changes nothing', catchUp(topics, weekInfo, 3, 2).topics.length === 0);

console.log(failed ? `\n${failed} plan check(s) failed` : '\nAll plan checks passed');
process.exit(failed ? 1 : 0);
