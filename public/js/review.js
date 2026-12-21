// review.js: spaced review of quiz questions the student got wrong.
// Missed questions are saved on their quiz attempt (quiz_attempts.missed); plan.js decides when each comes back.
import { getAll, get, put } from './db.js';
import { afterReview } from './plan.js';
import { esc, openModal, alertBox, $, $$ } from './ui.js';

const MAX_PER_SESSION = 10; // a short review is one the student actually finishes

// All missed questions, one per question text (a quiz taken twice is reviewed once).
// Returns { due: [...], total, nextAt } where nextAt is when the next one comes back (Infinity if none).
export async function reviewQueue(now = Date.now()) {
  const byQuestion = new Map();
  for (const attempt of await getAll('quiz_attempts')) {
    for (const item of attempt.missed || []) {
      const seen = byQuestion.get(item.question);
      if (!seen) byQuestion.set(item.question, { item, attemptIds: [attempt.id] });
      else {
        seen.attemptIds.push(attempt.id);
        if (item.dueAt < seen.item.dueAt) seen.item = item;
      }
    }
  }
  const all = [...byQuestion.values()];
  const later = all.filter((g) => g.item.dueAt > now).map((g) => g.item.dueAt);
  return { due: all.filter((g) => g.item.dueAt <= now), total: all.length, nextAt: Math.min(Infinity, ...later) };
}

// Save one answer on every copy of the question; a learned question (null) is removed.
async function saveAnswer(group, right) {
  const next = afterReview(group.item, right);
  for (const id of new Set(group.attemptIds)) {
    const attempt = await get('quiz_attempts', id);
    if (!attempt) continue;
    const missed = (attempt.missed || []).map((m) => (m.question === group.item.question ? next : m)).filter(Boolean);
    await put('quiz_attempts', { ...attempt, missed });
  }
}

// Open the review dialog. Resolves when it closes, so the caller can refresh its counts.
export async function openReview(due) {
  const groups = due.slice(0, MAX_PER_SESSION);
  const answered = [];
  const { result } = openModal({
    title: `Review ${groups.length} question${groups.length === 1 ? '' : 's'}`,
    wide: true,
    body: `<div class="stack-sm" id="review-box">
      <p class="small muted">You got these wrong before. Get one right and it comes back in 3 days, then 7. Get it right then and it's learned.</p>
      ${groups.map(({ item }, qi) => `<div class="quiz-card">
        <p class="quiz-q">${qi + 1}. ${esc(item.question)}</p>
        ${item.options.map((o, oi) => `<button class="quiz-option" type="button" data-q="${qi}" data-o="${oi}"><span class="badge">${'ABCD'[oi]}</span><span class="grow">${esc(o)}</span></button>`).join('')}
        <p class="quiz-explain" hidden></p>
      </div>`).join('')}
      <div id="review-score" aria-live="polite"></div>
    </div>`,
    actions: [{ label: 'Done', variant: 'primary' }],
    onOpen(el) {
      $('#review-box', el).addEventListener('click', async (e) => {
        const opt = e.target.closest('.quiz-option');
        if (!opt) return;
        const qi = Number(opt.dataset.q);
        if (answered[qi] !== undefined) return;
        const { item } = groups[qi];
        const right = Number(opt.dataset.o) === item.correct;
        answered[qi] = right;
        const card = opt.closest('.quiz-card');
        $$('.quiz-option', card).forEach((b) => {
          b.disabled = true;
          const idx = Number(b.dataset.o);
          if (idx === item.correct) b.classList.add('is-correct');
          else if (b === opt) b.classList.add('is-wrong');
        });
        const explain = $('.quiz-explain', card);
        explain.hidden = false;
        explain.textContent = `${right ? 'Correct, see you in a few days.' : `Not quite. Answer: ${'ABCD'[item.correct]}. It comes back tomorrow.`} ${item.explanation || ''}`;
        await saveAnswer(groups[qi], right);
        if (answered.filter((a) => a !== undefined).length === groups.length) {
          const score = answered.filter(Boolean).length;
          $('#review-score', el).innerHTML = alertBox(`Review done: ${score} of ${groups.length} right.`, score === groups.length ? 'success' : 'info');
        }
      });
    },
  });
  await result;
}
