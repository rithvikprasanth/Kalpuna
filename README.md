<div align="center">

<img src="docs/logo.svg" alt="LearnPath logo" width="88">

# LearnPath

**A free, private study planner with an AI study buddy.**<br>
Turn a goal into a week-by-week roadmap, then work through it with a focus timer, your own PDFs and simple AI explanations and quizzes. Progress comes from pages you actually read.

[**Open the live app**](https://learnpath-app.vercel.app) &nbsp;|&nbsp; [API reference](API.md) &nbsp;|&nbsp; [Contributing](CONTRIBUTING.md)

![License: MIT](https://img.shields.io/badge/license-MIT-005bb5)
![No build step](https://img.shields.io/badge/build-none-136a29)
![Vanilla JS](https://img.shields.io/badge/frontend-vanilla%20JS-f7df1e?logoColor=black)
![Hosted on Vercel](https://img.shields.io/badge/hosting-Vercel%20Hobby-000000)
![AI: OpenRouter free models](https://img.shields.io/badge/AI-OpenRouter%20free%20models-005bb5)

<img src="docs/screenshots/dashboard-v4.webp" alt="LearnPath dashboard: overall progress ring, focus time, streak, quiz average, pages read and progress by week" width="100%">

</div>

## Why LearnPath

Most study apps want a subscription, an account and your data. LearnPath is for students who can't pay for coaching or study apps, especially first-generation learners and students in smaller towns.

- **Free, no sign-up.** Open the link and start. Hosting (Vercel Hobby) and AI (OpenRouter free models) cost nothing.
- **Private by design.** No accounts and no student database. Roadmaps, PDFs and progress stay in your browser (IndexedDB). The AI only sees the text of **one page**, and only when you press an AI button.
- **Honest progress.** A page counts as read only after 5 seconds on it, so flipping through a PDF doesn't fake progress. Progress rolls up from PDF to topic to week to the whole roadmap.
- **Regional languages.** Study Buddy explains, quizzes and reads aloud in English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali or Marathi. English is the most reliable on free models.
- **Accessible.** Read aloud, an easy-to-read font (Atkinson Hyperlegible), large text, full keyboard use, visible focus and WCAG AA contrast in light and dark.
- **Works offline and on any screen.** Install it like an app; it opens without internet (only the AI needs a connection). Sidebar on laptops, icon rail on tablets, tab bar on phones.
- **Low data use.** No framework, no CDN, no build step. AI answers are cached, so the same page is never sent twice.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/roadmap-v4.webp" alt="Roadmap with a weekly trail and checkable topics"><br><sub><b>Roadmap.</b> A weekly trail of checkable topics. Each week's circle fills as you finish it.</sub></td>
    <td width="50%"><img src="docs/screenshots/pomodoro-v4.webp" alt="Pomodoro timer with a countdown ring and session dots"><br><sub><b>Pomodoro.</b> A timer that never drifts, with presets and your own lengths. Every session is saved to a topic.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/study-buddy-v4.webp" alt="PDF reader with a page map and an AI explanation in the side panel"><br><sub><b>Reader and Study Buddy.</b> A page map shows what you've read; the AI explains the current page in simple words.</sub></td>
    <td width="50%"><img src="docs/screenshots/focus-blocks-v4.webp" alt="Focus blocks planner with a weekly focus chart"><br><sub><b>Focus blocks.</b> Plan study time by day or week and start a block in one click.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-dark-v4.webp" alt="Dashboard in the dark theme"><br><sub><b>Dark theme.</b> Turns on by itself at 8:30 pm and off at 6 am. You can switch any time.</sub></td>
    <td width="50%"><img src="docs/screenshots/settings-v4.webp" alt="Settings with timer lengths, accessibility options and data backup"><br><sub><b>Settings.</b> Timer lengths, theme, AI language, accessibility, your own AI key, backup and reset.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/phone-dashboard-v4.webp" alt="Dashboard on a phone" width="240">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-reader-v4.webp" alt="PDF reader on a phone with a Study Buddy button" width="240">
</p>

## Features

| Area | What it does |
|---|---|
| **AI roadmap** | Enter a goal, level, 1-25 hours a week and 1-25 weeks. The AI returns strict JSON (weeks, then topics), which the server checks and retries once if the shape is wrong. If the free models are busy, the browser tries again automatically, up to 3 times. It never makes up a fake plan: if every try fails, you see why and can press **Try again**. Keep several roadmaps; one is active. |
| **Pomodoro** | Lengths you choose (focus 1-120 min, breaks 1-60 min, long break after 2-8 sessions) plus presets. Time comes from timestamps, so it survives tab sleep, refreshes and a second open tab. Start, pause, resume, skip, reset, auto-start, sound and a notification. Each focus session is saved to a topic. |
| **Focus blocks** | Plan blocks by date, time, length and topic in a day or week view, marked planned, done or missed. **Start** runs the timer for that topic and block length. Weekly focus chart with today highlighted. |
| **Reader** | Upload a PDF (up to 20 MB, stored in your browser) to a topic or as general reading. PDF.js reader with page buttons, zoom, keyboard shortcuts, a page map, and it reopens at your last page. |
| **AI Study Buddy** | **Explain simply** (about 5 bullet points), **Quiz me** (3 multiple-choice questions, score saved per topic) and **Read aloud**, in all 8 languages. Pages with no text (scanned images) are detected and never sent. |
| **Dashboard** | Overall progress ring, focus time today and this week, study streak, quiz average, pages read, progress by week, a weekly focus chart and upcoming blocks. |
| **Settings** | Timer lengths, theme, AI language, easy-to-read font, large text, your own AI key, JSON export and import, reset, storage used and an About card. |

PowerPoint files aren't supported (free hosting can't convert them). The app asks you to save the file as a PDF first.

## How it works

```
Browser (vanilla JS, IndexedDB)  --POST /api/ai-->  Vercel function  -->  OpenRouter (free models)
 roadmaps, PDFs, progress,          { action, language, input }        adds the secret key, checks
 AI cache, settings                                                    the answer, retries once
```

- **Frontend:** plain HTML, one `styles.css` built on design tokens, and ES modules. No framework, no build step.
- **Look:** quiet neutral surfaces with one blue accent. Frosted glass only on the sidebar, the phone bars, dialogs and toasts, with solid surfaces when the device asks for less transparency.
- **Backend:** one serverless function, [`api/ai.js`](api/ai.js) (Node.js, built-in `fetch`). No server database.
- **Storage:** IndexedDB through a small wrapper, [`public/js/db.js`](public/js/db.js). `localStorage` only holds the theme, the running timer and an optional personal AI key.
- **Offline:** a service worker ([`public/sw.js`](public/sw.js)) keeps a copy of the app's own files. It always tries the network first and never caches AI calls or your study data.
- **Libraries** (installed with npm, copied to `public/vendor` by `npm run vendor`, and committed): `pdfjs-dist`, `chart.js`, `@fontsource/inter`, `@fontsource/atkinson-hyperlegible`.

See [API.md](API.md) for the IndexedDB stores and the `/api/ai` contract.

### How the AI is "taught" (no training involved)

We don't train or fine-tune a model. That isn't possible for free, and it isn't needed. Instead, the model is taught with carefully written prompts in [`api/prompts.js`](api/prompts.js):

1. **One system prompt per action** (`roadmap`, `explain`, `quiz`). It sets the role, the rules (for example "exactly 3 questions, 4 options each") and the answer language.
2. **The exact output shape**, such as the JSON structure for roadmaps and quizzes.
3. **A worked example** (few-shot): a sample input and the ideal answer, shown before the real request. Models copy the pattern they see.

The server then **checks** every answer. It pulls out the JSON, validates each field, and asks the model once more if the shape is wrong. The browser checks it again before saving.

### Safety and free-tier protection

- The function is **not** a general proxy. It accepts only the 3 AI actions plus `speak`, only the 8 languages, and at most 4,000 characters of input.
- The OpenRouter key lives only in a server environment variable. It is never in the browser or the repo.
- **Server limits on the shared key:** each IP gets 8 requests a minute and 50 a day (so a whole class on one campus Wi-Fi still works), and everyone together gets 18 a minute (OpenRouter's free tier allows 20). They are kept in memory, so they are best-effort, but they stop a script from draining the quota in minutes.
- **Each browser** gets 15 AI requests a day, shown in the sidebar and the reader. Automatic retries don't count, and every answer is cached.
- **Bring your own key:** Settings, then *Use your own AI key*. It stays in that browser's `localStorage` (never in backups), is sent in an `X-User-Api-Key` header with each request, is never stored or logged on the server, and skips the shared limits.
- Up to 3 free models (`OPENROUTER_MODELS`) are tried in order. "Thinking" is turned off, which makes answers about twice as fast and stops long plans being cut off.
- **Security headers** in `vercel.json`: a strict Content-Security-Policy (no inline scripts, same-origin only, no framing), `nosniff`, no referrer and a locked-down Permissions-Policy.
- **Read aloud** uses a voice installed on your device first, so nothing is sent. Many devices (for example Chrome on Windows) only have English and Hindi voices. For the other languages the browser asks `/api/ai` (`action: "speak"`) for MP3 audio, which the function gets from Google Translate's free speech service (the one the open-source gTTS library uses). It needs no key, but it is unofficial and could change. It has its own per-IP limit and never uses the AI quota.
- **Import** checks the whole backup file before replacing anything, so a damaged file can't wipe your data.

## Getting started

You need Node.js 18 or newer.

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
| `npm run dev` | Local server: the static files plus `POST /api/ai` (the same handler Vercel runs) |
| `npm run smoke` | Quick checks with no real AI calls: the API (validation, rate limits, own key, mock answers) and the timer (long breaks, one save per session, length changes, focus blocks). CI runs it on every push. |
| `npm run vendor` | Copies the library files from `node_modules` into `public/vendor` |

### Environment variables

| Name | Example | Notes |
|---|---|---|
| `OPENROUTER_API_KEY` | `sk-or-...` | From openrouter.ai, then Keys (free account). Never commit it. |
| `OPENROUTER_MODELS` | `nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free` | Up to 3 free model IDs (ending in `:free`), best first. Pick models where reasoning is **not mandatory**. The free list changes often: <https://openrouter.ai/models?max_price=0> |
| `AI_MOCK` | `1` | Optional, local testing only: sample answers, no OpenRouter calls. |

## Deploy on Vercel (free Hobby plan)

1. Sign in at [vercel.com](https://vercel.com) with the GitHub account that owns the repo.
2. **Add New, then Project**, and import `LearnPath`.
3. Framework preset **Other**, no build command, output directory **public**.
4. Add `OPENROUTER_API_KEY` and `OPENROUTER_MODELS` as environment variables.
5. **Deploy.** Every push to `main` redeploys automatically.

`vercel.json` sets the output directory, the security headers, and a 60-second limit for `api/ai.js` (the function stops waiting for OpenRouter after 55 seconds).

## Try it in 5 minutes

1. **Roadmap, then New roadmap**: "Learn Python basics", Beginner, 5 hours a week, 3 weeks. Tick a topic and watch its week fill.
2. Press **Study** on a topic. The timer starts for it. Refresh the page: the timer keeps the right time.
3. **Study Material**: upload a PDF. Stay on a page for 5 seconds and watch it turn green in the page map. Flip quickly through others and see that they don't count.
4. Press **Explain simply**, then **Read aloud**. Press **Quiz me** and answer the 3 questions.
5. **Focus Blocks**: add a block for later today, open the week view and press **Start**.
6. **Dashboard** and **Settings**: try the dark theme, the easy-to-read font and Export.

## Project structure

```
api/ai.js               Vercel function: checks, rate limits, OpenRouter call, retries, speech
api/prompts.js          the "teaching" prompts and few-shot examples
public/index.html       app shell (sidebar + main area)
public/styles.css       design tokens and every component
public/js/              database, router, timer, AI client, progress roll-up, UI parts
public/js/pages/        one file per screen
public/sw.js            service worker (offline copy of the app files)
public/manifest.webmanifest  install details (name, icons, colors)
public/vendor/          pdf.js, chart.js and fonts (copied by npm run vendor)
dev-server.js           local server: static files + POST /api/ai
tests/smoke.js          API checks
tests/timer.js          timer checks (runs the real timer with a fake clock)
.github/workflows/ci.yml   runs npm run smoke on every push and pull request
docs/                   logo and the screenshots in this README
```

## Contributing

Ideas and fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the project, the conventions to follow and good first issues.

## License

[MIT](LICENSE)
