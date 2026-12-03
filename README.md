<div align="center">

<img src="docs/logo.svg" alt="LearnPath logo" width="88">

# LearnPath

**A free, private, AI-powered study planner.**<br>
Turn a goal into a week-by-week roadmap, then study it with focus timers, your own PDFs and an AI study buddy, with progress you can trust.

[**Open the live app**](https://learnpath-app.vercel.app) · [API reference](API.md) · [Contributing](CONTRIBUTING.md)

![License: MIT](https://img.shields.io/badge/license-MIT-005bb5)
![No build step](https://img.shields.io/badge/build-none-136a29)
![Vanilla JS](https://img.shields.io/badge/frontend-vanilla%20JS-f7df1e?logoColor=black)
![Hosted on Vercel](https://img.shields.io/badge/hosting-Vercel%20Hobby-000000)
![AI: OpenRouter free models](https://img.shields.io/badge/AI-OpenRouter%20free%20models-005bb5)

<img src="docs/screenshots/dashboard-v3.webp" alt="LearnPath dashboard showing overall progress, focus time, streak and weekly progress" width="100%">

</div>

## Why LearnPath

Most study apps want a subscription, an account and your data. LearnPath is built for students who can't afford paid coaching, especially first-generation learners and students in smaller towns.

- **Free, no sign-up.** Open the link and start. Hosting (Vercel Hobby) and AI (OpenRouter free models) cost nothing.
- **Private by design.** There are no accounts and no student database. Roadmaps, PDFs and progress live only in the browser (IndexedDB). Only the text of **one page** is sent to the AI, and only when the student clicks an AI button. Read aloud uses the device's own voice; only if the device has none for the chosen language is the short summary sent for speech (see below).
- **Honest progress.** A page counts as read only after 5 seconds on it, so flipping through a PDF doesn't fake progress. Completion % is calculated from real reading, then rolled up from material to topic to week to overall.
- **Regional languages.** Study Buddy answers, and reads aloud, in English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali or Marathi.
- **Accessible.** Read aloud (browser text-to-speech), an easy-to-read font (Atkinson Hyperlegible), large text, full keyboard use, visible focus and WCAG AA contrast in light and dark themes.
- **Works on any screen.** A full sidebar on laptops, an icon rail on tablets, and a top bar with an iOS-style tab bar on phones. Text, spacing and rings scale smoothly with the screen width.
- **Low data use.** No framework, no CDN, no build step, and AI answers are cached so the same page is never sent twice.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/roadmap-v3.webp" alt="Roadmap with a weekly trail and checkable topics"><br><sub><b>Roadmap.</b> A weekly trail with checkable topics; week nodes fill as you finish.</sub></td>
    <td width="50%"><img src="docs/screenshots/pomodoro-v3.webp" alt="Pomodoro timer with a countdown ring and session dots"><br><sub><b>Pomodoro.</b> Drift-proof timer, adjustable lengths, every session logged to a topic.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/study-buddy-v3.webp" alt="PDF viewer with a page map and an AI explanation"><br><sub><b>Study viewer + Study Buddy.</b> A page-completion map and a simple-words AI explanation.</sub></td>
    <td width="50%"><img src="docs/screenshots/focus-blocks-v3.webp" alt="Focus blocks planner"><br><sub><b>Focus blocks.</b> Plan study sessions by day or week and start one in a click.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-dark-v3.webp" alt="Dashboard in the dark theme"><br><sub><b>Dark theme.</b> A calm graphite dark mode; every screen works in light and dark.</sub></td>
    <td width="50%"><img src="docs/screenshots/settings-v3.webp" alt="Settings page with accessibility options and data export"><br><sub><b>Settings.</b> Accessibility, language, your own AI key, backup and reset.</sub></td>
  </tr>
</table>

## Features

| Area | What it does |
|---|---|
| **AI roadmap** | Enter a goal, level, 1-25 hours/week and 1-25 weeks. The AI returns strict JSON (weeks → topics) that the server validates, retrying once if the shape is wrong. The browser also retries automatically (up to 3 tries) if the free models are busy. It never invents a fake plan: if every try fails, the student sees why and clicks **Try again**. Keep several roadmaps; one is active. |
| **Pomodoro** | Student-set lengths (focus 1-120, breaks 1-60, long break after 2-8 sessions) with presets. Time is computed from timestamps, so it never drifts and survives tab sleep and refresh. Start, pause, resume, skip, reset, auto-start, sound and notification. Each focus session is logged to a topic. |
| **Focus blocks** | Plan blocks by date, time, duration and topic in day or week view, with planned / done / missed status. **Start** launches the Pomodoro for that topic. Weekly focus-hours chart. |
| **Study viewer** | Upload a PDF (max 20 MB, stored in the browser) to a topic or as general reading. PDF.js viewer with page navigation, zoom, keyboard shortcuts, resume at the last page, and a page-completion map. |
| **AI Study Buddy** | **Explain simply** (about 5 bullets), **Quiz me** (3 multiple-choice cards, score saved per topic) and **Read aloud** in all 8 languages. Scanned pages with no text are detected and never sent. |
| **Dashboard** | Overall % ring, focus today and this week, streak, per-week progress, quiz average, pages read, AI requests left and upcoming blocks. |
| **Settings** | Pomodoro lengths, theme, AI language, easy-to-read font, large text, your own AI key, JSON export and import, reset, storage used and an About card. |

PowerPoint files aren't supported (they can't be converted on free hosting). The app tells students to save as PDF first.

## How it works

```
Browser (vanilla JS, IndexedDB)  ──POST /api/ai──▶  Vercel function  ──▶  OpenRouter (free models)
 roadmaps, PDFs, progress,          { action, language, input }        adds the secret key, validates
 AI cache, settings                                                    the answer, retries once
```

- **Frontend:** plain HTML, one `styles.css` built on design tokens, and ES modules. No framework and no build step.
- **Design:** an Apple-inspired "liquid glass" look: frosted translucent panels, capsule buttons and iOS-style switches. It falls back to solid surfaces when the browser lacks blur support or the user asks for reduced transparency, and keeps WCAG AA contrast in both themes.
- **Backend:** one serverless function, [`api/ai.js`](api/ai.js) (Node.js, built-in `fetch`). No server database.
- **Storage:** IndexedDB via a small wrapper, [`public/js/db.js`](public/js/db.js). `localStorage` only holds the theme, the running timer and an optional personal AI key.
- **Libraries** (installed with npm, copied to `public/vendor` by `npm run vendor` and committed): `pdfjs-dist`, `chart.js`, `@fontsource/inter`, `@fontsource/atkinson-hyperlegible`.

See [API.md](API.md) for the IndexedDB stores and the `/api/ai` contract.

### How the AI is "taught" (no training involved)

We do not train or fine-tune a model; that isn't possible for free and isn't needed. Instead the model is taught with carefully written prompts in [`api/prompts.js`](api/prompts.js):

1. **A system prompt per action** (`roadmap`, `explain`, `quiz`) that sets the role, the rules (for example "exactly 3 questions, 4 options each") and the answer language.
2. **The exact output shape**, such as the JSON structure for roadmaps and quizzes.
3. **A worked example** (few-shot): a sample input and the ideal answer, shown before the real request. Models copy the pattern they see.

The server then **verifies** every answer. It extracts the JSON, validates each field and asks the model once more if the shape is wrong. The browser checks it again before saving.

### Safety and free-tier protection

- The function is **not** a general proxy: it accepts only the 3 AI actions plus `speak`, and 8 languages, and caps input at 4,000 characters.
- The OpenRouter key lives only in a server environment variable, never in the browser or the repo.
- **Server-side rate limits** on the shared key: per IP 8 requests/minute and 50/day (so a whole class on one campus Wi-Fi still works), and 18/minute overall (OpenRouter's free tier allows 20/minute). They're held in memory, so they are best-effort, but they stop a script from draining the quota in minutes.
- **Bring your own key:** Settings → *Use your own AI key*. It stays in that browser's `localStorage` (never in backups), is sent in an `X-User-Api-Key` header for the request, is never stored or logged, and skips the shared limits.
- Each browser is limited to 15 AI requests per day (shown in the UI), and every answer is cached.
- Up to 3 free fallback models (`OPENROUTER_MODELS`) are tried in order. "Thinking" is turned off, which makes answers about twice as fast and stops long plans being cut off.
- **Security headers** in `vercel.json`: a strict Content-Security-Policy (no inline scripts, same-origin only, no framing), `nosniff`, no referrer and a locked-down Permissions-Policy.
- **Read aloud** first uses a voice installed on the device (nothing is sent). Many devices, such as Chrome on Windows, only have English and Hindi voices, so for the other languages the browser asks `/api/ai` (`action: "speak"`) for MP3 audio. The function gets it from Google Translate's free speech service (the one the open-source gTTS library uses). It needs no key but is unofficial, so it could change; it has its own per-IP limit and never touches the AI quota.
- Importing a backup validates the whole file before anything is replaced, so a damaged file can't wipe your data.

## Getting started

Requires Node.js 18 or newer.

```bash
git clone https://github.com/rithvikprasanth/LearnPath.git
cd LearnPath
npm install
cp .env.example .env      # Windows: copy .env.example .env
# edit .env: add your OpenRouter key and free model IDs
npm run dev               # http://localhost:3000
```

No key yet? Set `AI_MOCK=1` in `.env` to get sample AI answers without calling OpenRouter.

| Script | What it does |
|---|---|
| `npm run dev` | Local server: static files plus `POST /api/ai` (same handler as Vercel) |
| `npm run smoke` | Quick API checks: validation, rate limit, own key, mock answers (no real AI calls) |
| `npm run vendor` | Copies library files from `node_modules` into `public/vendor` |

### Environment variables

| Name | Example | Notes |
|---|---|---|
| `OPENROUTER_API_KEY` | `sk-or-...` | From openrouter.ai → Keys (free account). Never commit it. |
| `OPENROUTER_MODELS` | `nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free` | Up to 3 free model IDs (ending in `:free`) in priority order. Choose models whose reasoning is **not mandatory**. The free list changes often: <https://openrouter.ai/models?max_price=0> |
| `AI_MOCK` | `1` | Optional, local testing only: canned answers, no OpenRouter calls. |

## Deploy on Vercel (free Hobby plan)

1. The **owner of the GitHub repo** signs in at [vercel.com](https://vercel.com) with GitHub.
2. **Add New → Project →** import `LearnPath`.
3. Framework preset **Other**, no build command, output directory **public**.
4. Add `OPENROUTER_API_KEY` and `OPENROUTER_MODELS` as environment variables.
5. **Deploy.** Every push to `main` redeploys automatically.

`vercel.json` sets the output directory, the security headers, and a 60-second maximum duration for `api/ai.js` (the function stops waiting for OpenRouter after 55 s).

## Try it in 5 minutes

1. **Roadmap → New roadmap**: "Learn Python basics", Beginner, 5 h/week, 3 weeks. Check off a topic and watch the week fill.
2. Click **Study** on a topic. The Pomodoro starts for it. Refresh the page and the timer keeps the right time.
3. **Study Material**: upload a PDF, stay on a page for 5 seconds and watch it turn green in the page map. Flip quickly through others and see they don't count.
4. **Explain simply**, then **Read aloud**. Click **Quiz me** and answer the 3 cards.
5. **Focus Blocks**: add a block for later today, open Week view and press **Start**.
6. **Dashboard** and **Settings**: try the dark theme, the easy-to-read font and Export.

## Project structure

```
api/ai.js            Vercel function: validation, rate limits, OpenRouter call, retries
api/prompts.js       the "teaching" prompts and few-shot examples
public/index.html    app shell (sidebar + main)
public/styles.css    design tokens + all components
public/js/           db, router, timer, AI client, progress roll-up, UI components, pages/
public/vendor/       pdf.js, chart.js, fonts (copied by npm run vendor)
dev-server.js        local server: static files + POST /api/ai
tests/smoke.js       API smoke tests
docs/                logo and the screenshots used in this README
```

## Contributing

Ideas and fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the project, the conventions to follow and good first issues.

## License

[MIT](LICENSE)
