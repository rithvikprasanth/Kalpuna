# Contributing to LearnPath

Thanks for helping. LearnPath is a small, deliberately simple app: plain HTML, CSS and vanilla JavaScript, one serverless function, and no build step. Please keep it that way unless a change clearly needs more.

## Run it locally

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev              # http://localhost:3000
```

Set `AI_MOCK=1` in `.env` to develop without an OpenRouter key. Before opening a pull request, run:

```bash
npm run smoke
```

## Conventions

- **Design tokens only.** Colors, spacing, radius, shadows and font sizes come from the variables at the top of `public/styles.css`. No one-off colors or sizes.
- **Reuse the components.** One modal, one toast, one button style, one card, one progress bar (`public/js/ui.js`). Every page uses them.
- **Keep it private.** Study data stays in the browser. Don't add trackers, accounts or anything that sends student data to a server. Only one page of text goes to the AI, and only on a click.
- **Accessible by default.** Keep keyboard use, visible focus, labels and WCAG AA contrast working in light and dark themes, and respect `prefers-reduced-motion`.
- **Escape user text.** Anything a student or the AI wrote goes through `esc()` before it reaches `innerHTML`.
- **No secrets in the repo.** The OpenRouter key lives only in environment variables and `.env`, which is git-ignored.
- **Plain JS, clear comments.** Readers are beginners; write code a beginner can follow.

## Pull requests

1. Fork, branch from `main`, and keep each pull request to one change.
2. Describe what changed and why. Add a screenshot for UI changes (both themes if colors are involved).
3. Make sure `npm run smoke` passes and there are no errors in the browser console.

## Good first issues

- Show the focus-hours chart in minutes with a daily goal line.
- A flip-card style for the quiz.
- A celebration animation when a topic or week is completed.
- Keyboard shortcuts help dialog.
- More unit tests for the progress roll-up and the JSON validators.

## Reporting bugs

Open an issue with the steps to reproduce, what you expected, what happened, and your browser. Never paste an API key.
