// demo.js: fills the app with a sample study plan so a first-time visitor can see every
// screen without creating a roadmap or uploading a PDF. Every record id starts with "demo-",
// so clearDemo() removes exactly these and never touches the student's own data.
import { getAll, put, putMany, del, STORE_NAMES, KEY_PATHS } from './db.js';
import { dateKey, setLoading, toast } from './ui.js';
import { refresh } from './router.js';
import { dayAfter } from './plan.js';

const DAY = 86400000;
const PREFIX = 'demo-';

// [week title, focus, [[topic, hours, done?], ...]]
const WEEKS = [
  ["Electric charge and Coulomb's law", 'Charges, conservation and the inverse-square force', [['Electric charge and its properties', 2, true], ["Coulomb's law", 3, true], ['Superposition of forces', 2, true]]],
  ['Electric field', 'Field lines, dipoles and continuous charge', [['Electric field and field lines', 3, true], ['Electric dipole', 3, true], ['Dipole in a uniform field', 2, false]]],
  ["Gauss's law", 'Flux and its applications', [['Electric flux', 2, false], ["Gauss's law statement", 3, false], ['Fields from symmetric charge shapes', 4, false]]],
  ['Potential and capacitors', 'Energy, potential and capacitance', [['Electric potential', 3, false], ['Equipotential surfaces', 2, false], ['Capacitors in circuits', 4, false]]],
];

// Six short pages of real notes, so "Explain simply" and "Quiz me" have text to work on.
const PAGES = [
  ["Coulomb's law", 'Two point charges attract or repel each other with a force that is directly proportional to the product of the charges and inversely proportional to the square of the distance between them.', 'F = k q1 q2 / r^2, where k is about 9 x 10^9 N m^2 / C^2.', 'Like charges repel. Unlike charges attract. The force acts along the line joining the charges.'],
  ['Superposition of forces', 'When more than two charges are present, the force on any one charge is the vector sum of the forces from each of the others, taken one at a time.'],
  ['Electric field', 'The electric field at a point is the force per unit positive test charge placed there: E = F / q.', 'Field lines start on positive charges and end on negative charges. They never cross.'],
  ['Electric dipole', 'A dipole is a pair of equal and opposite charges separated by a small distance. Its dipole moment is p = q x 2a, pointing from the negative to the positive charge.'],
  ["Gauss's law", 'The total electric flux through any closed surface equals the enclosed charge divided by epsilon-zero.', 'It makes fields from symmetric charge shapes easy to calculate.'],
  ['Electric potential', 'The potential at a point is the work done per unit charge in bringing a positive test charge from infinity to that point.'],
];

// A tiny hand-written PDF (Helvetica text only): small, and needs no library to make.
function buildPdf() {
  const esc = (s) => s.replace(/[()\\]/g, '\\$&');
  const n = PAGES.length;
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Kids[${PAGES.map((_, i) => `${3 + i * 2} 0 R`).join(' ')}]/Count ${n}>>`];
  PAGES.forEach(([title, ...paras], i) => {
    const lines = [];
    for (const text of paras) {
      let line = '';
      for (const word of text.split(' ')) {
        if (`${line} ${word}`.length > 62) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
      }
      lines.push(line, '');
    }
    const body = `BT /F2 26 Tf 56 720 Td (${esc(title)}) Tj ET\nBT /F1 15 Tf 56 670 Td 24 TL ${lines.map((l) => `(${esc(l)}) Tj T*`).join(' ')} ET`;
    objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents ${4 + i * 2} 0 R/Resources<</Font<</F1 ${3 + n * 2} 0 R/F2 ${4 + n * 2} 0 R>>>>>>`);
    objs.push(`<</Length ${body.length}>>stream\n${body}\nendstream`);
  });
  objs.push('<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>');
  return `%PDF-1.4\n${objs.map((o, i) => `${i + 1} 0 obj\n${o}\nendobj\n`).join('')}trailer\n<</Root 1 0 R/Size ${objs.length + 1}>>\n%%EOF`;
}

export async function hasDemo() {
  return (await getAll('paths')).some((p) => p.id.startsWith(PREFIX));
}

export async function loadDemo() {
  const now = Date.now();
  const pathId = `${PREFIX}path`;
  const others = await getAll('paths');
  // The demo plan becomes the active one; the student's own plans are kept, just not active.
  await putMany('paths', others.map((p) => ({ ...p, active: false })));
  await put('paths', {
    id: pathId, title: 'Class 12 Physics: Electrostatics', goal: 'Class 12 Physics: Electrostatics', level: 'intermediate',
    hoursPerWeek: 8, weeks: WEEKS.length, language: 'en', active: true, source: 'demo',
    createdAt: now - 15 * DAY, // week 3 now, with a week-2 topic still open: shows "behind" and Catch up
    examDate: dateKey(new Date(now + 24 * DAY)),
    weekInfo: WEEKS.map(([title, focus], i) => ({ week: i + 1, title, focus })),
  });

  const topics = [];
  WEEKS.forEach(([, , list], wi) => list.forEach(([title, estHours, done], order) => topics.push({
    id: `${PREFIX}t${topics.length}`, pathId, week: wi + 1, order, title, description: '', estHours, done, doneAt: done ? now - DAY : null,
  })));
  await putMany('topics', topics);
  const t = (i) => topics[i].id;

  // Focus sessions: [days ago, minutes]. The last week is busy; older ones fill in the study calendar.
  const sessions = [[0, 50], [0, 25], [1, 25], [1, 25], [1, 50], [2, 25], [3, 25], [3, 50], [4, 25], [5, 25], [5, 25], [6, 25],
    [8, 50], [9, 25], [10, 100], [12, 25], [13, 75], [16, 25], [19, 50], [23, 25], [26, 50], [33, 25], [40, 50]];
  await putMany('pomodoro_sessions', sessions.map(([ago, minutes], i) => ({
    id: `${PREFIX}s${i}`, topicId: t(i % 6), pathId, startedAt: now - ago * DAY - minutes * 60000, endedAt: now - ago * DAY,
    minutes, plannedMinutes: minutes, status: 'completed',
  })));

  const day = (offset) => dateKey(new Date(now + offset * DAY));
  await putMany('focus_blocks', [
    { id: `${PREFIX}b1`, date: day(1), start: '07:30', duration: 25, topicId: t(5), status: 'planned', createdAt: now },
    { id: `${PREFIX}b2`, date: day(2), start: '19:00', duration: 50, topicId: t(6), status: 'planned', createdAt: now },
    { id: `${PREFIX}b3`, date: day(3), start: '18:00', duration: 75, topicId: t(7), status: 'planned', createdAt: now },
    { id: `${PREFIX}b4`, date: day(-1), start: '18:00', duration: 50, topicId: t(3), status: 'done', createdAt: now },
  ]);

  const pdf = buildPdf();
  const materialId = `${PREFIX}m1`;
  await put('materials', {
    id: materialId, topicId: t(5), pathId, name: 'Electrostatics notes.pdf', size: pdf.length, type: 'application/pdf',
    blob: new Blob([pdf], { type: 'application/pdf' }), totalPages: PAGES.length, createdAt: now - 3 * DAY,
  });
  // Pages 1-4 read properly, page 5 only glanced at (so it doesn't count).
  await putMany('page_progress', [1, 2, 3, 4, 5].map((page) => ({
    id: `${materialId}:${page}`, materialId, page, seconds: page < 5 ? 40 : 2, completed: page < 5, visitedAt: now - DAY,
  })));
  await putMany('quiz_attempts', [
    { id: `${PREFIX}q1`, topicId: t(1), materialId, page: 1, score: 3, total: 3, createdAt: now - 2 * DAY },
    { id: `${PREFIX}q2`, topicId: t(2), materialId, page: 2, score: 2, total: 3, createdAt: now - DAY,
      // The one question missed yesterday is due for review today.
      missed: [{ question: 'Three charges act on a fourth. How do you find the total force on it?', options: ['Add the sizes of the forces', 'Add the forces as vectors', 'Take only the largest force', 'Multiply the forces'], correct: 1, explanation: 'Superposition: each force is worked out on its own, then they are added as vectors.', step: 0, dueAt: dayAfter(now) }] },
  ]);
  await put('settings', { key: `reader:${materialId}`, value: { page: 3, zoom: 1.2 } });
  return pathId;
}

// One click handler for the "Explore with demo data" and "Clear demo data" buttons on any page.
export async function demoButtons(e) {
  const btn = e.target.closest('[data-load-demo], [data-clear-demo]');
  if (!btn) return;
  setLoading(btn, true);
  if (btn.hasAttribute('data-load-demo')) {
    await loadDemo();
    toast('Demo data loaded. Look around, then clear it whenever you like.', 'success');
  } else {
    await clearDemo();
    toast('Demo data cleared.', 'success');
  }
  refresh();
}

// Remove every demo record, then make the newest remaining roadmap active (if any).
export async function clearDemo() {
  for (const store of STORE_NAMES) {
    const key = KEY_PATHS[store];
    for (const row of await getAll(store)) {
      const id = String(row[key]);
      // Also rows the visitor made while exploring (a quiz on the demo PDF, a focus session on a demo topic).
      const linked = [row.pathId, row.topicId, row.materialId].some((v) => String(v || '').startsWith(PREFIX));
      if (id.startsWith(PREFIX) || id.startsWith(`reader:${PREFIX}`) || linked) await del(store, row[key]);
    }
  }
  const rest = (await getAll('paths')).sort((a, b) => b.createdAt - a.createdAt);
  if (rest.length && !rest.some((p) => p.active)) await put('paths', { ...rest[0], active: true });
}
