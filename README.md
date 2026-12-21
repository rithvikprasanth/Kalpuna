<div align="center">

<img src="docs/logo.svg" alt="Kalpuna logo" width="88">

# Kalpuna

**A free study planner that helps you focus on one thing at a time.**<br>
Tell it what you want to learn and it plans your weeks. Then study with a focus timer, read your own PDFs and ask the AI to explain a page or quiz you on it. Your progress only grows when you really read.

[**Open the live app**](https://kalpuna.vercel.app) &nbsp;|&nbsp; [API reference](API.md) &nbsp;|&nbsp; [Contributing](CONTRIBUTING.md)

[![Tests](https://github.com/rithvikprasanth/Kalpuna/actions/workflows/ci.yml/badge.svg)](https://github.com/rithvikprasanth/Kalpuna/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-005bb5)
![No build step](https://img.shields.io/badge/build-none-136a29)
![Vanilla JS](https://img.shields.io/badge/frontend-vanilla%20JS-f7df1e?logoColor=black)
![Hosted on Vercel](https://img.shields.io/badge/hosting-Vercel%20Hobby-000000)
![AI: OpenRouter free models](https://img.shields.io/badge/AI-OpenRouter%20free%20models-005bb5)

<img src="docs/screenshots/dashboard-v6.webp" alt="Kalpuna dashboard: overall progress ring, focus time, streak, quiz average, pages read and progress by week" width="100%">

</div>

## Why Kalpuna

*Kalpuna* means "to learn" in Tulu, the language spoken around Mangaluru on the coast of Karnataka. The app was made in Bengaluru by someone with roots there. The logo is a diya, the small oil lamp: one steady flame, the kind of calm, focused light that good study needs.

Most study apps want a subscription, an account and your data. We built Kalpuna for students who can't pay for coaching or study apps, especially first-generation learners and students in smaller towns.

- **Free, and no sign-up.** Open the link and start. It runs on free hosting and free AI models, so nobody has to pay.
- **Your data stays with you.** There are no accounts and no database of students. Your roadmaps, PDFs and progress live in your own browser. The AI only ever sees the text of one page, and only when you press an AI button.
- **Progress you can trust.** A page counts as read only after you've spent 5 seconds on it, so flicking through a PDF doesn't count. Pages add up to topics, topics to weeks, and weeks to your whole plan.
- **Your language.** Study Buddy can explain, quiz and read aloud in English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali or Marathi. English works best on the free models.
- **Easy to use for everyone.** Read aloud, an easy-to-read font, large text, full keyboard use and colours with strong contrast, in light and dark.
- **Works offline and on any screen.** You can install it like an app, and it opens without internet (only the AI needs a connection). It fits laptops, tablets and phones.
- **Light on data.** Pages are small, and AI answers are saved, so the same page is never sent twice.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/roadmap-v6.webp" alt="Roadmap with a weekly trail and checkable topics"><br><sub><b>Roadmap.</b> Your plan, week by week. Tick topics as you go and watch each week fill up.</sub></td>
    <td width="50%"><img src="docs/screenshots/pomodoro-v6.webp" alt="Pomodoro timer with a countdown ring and session dots"><br><sub><b>Pomodoro.</b> Study in focused bursts with short breaks. Pick a preset or set your own lengths.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/study-buddy-v6.webp" alt="PDF reader with a page map and an AI explanation in the side panel"><br><sub><b>Reader and Study Buddy.</b> See which pages you've read, and ask the AI to explain the page in front of you.</sub></td>
    <td width="50%"><img src="docs/screenshots/focus-blocks-v6.webp" alt="Focus blocks planner with a weekly focus chart"><br><sub><b>Focus blocks.</b> Put study time in your week, then start it with one click when the time comes.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-dark-v6.webp" alt="Dashboard in the dark theme"><br><sub><b>Dark theme.</b> Comes on by itself at 8:30 pm and goes off at 6 am. You can switch whenever you like.</sub></td>
    <td width="50%"><img src="docs/screenshots/settings-v6.webp" alt="Settings with timer lengths, accessibility options and data backup"><br><sub><b>Settings.</b> Timer lengths, language, reading options, backups and more.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/about-v6.webp" alt="The About Kalpuna card in Settings: free and open source, private by design, regional languages, accessible, low data use and honest progress"><br><sub><b>About.</b> Who Kalpuna is for and what it promises: free, private, in your language and honest about progress.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/phone-dashboard-v6.webp" alt="Dashboard on a phone" width="240">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-reader-v6.webp" alt="PDF reader on a phone with a Study Buddy button" width="240">
</p>

## Features

| Area | What it does |
|---|---|
| **AI roadmap** | Tell it your goal, your level, how many hours a week you have (1 to 25) and for how many weeks (1 to 25). It plans each week with topics to tick off. If the free AI is busy, it quietly tries again a few times. It never invents a plan behind your back: if it can't make one, it tells you and you can try again. You can keep several roadmaps and pick which one you're working on. |
| **Pomodoro** | Pick a preset or set your own focus and break lengths. The timer keeps the right time even if you refresh, close the laptop lid or open the app in another tab. It can play a sound and send a notification when time is up, and every focus session is saved to the topic you studied. |
| **Focus blocks** | Plan study time for a date and time, linked to a topic, and see it by day or by week. Press **Start** when it's time and the timer runs for that block. A chart shows your focus time for the week. |
| **Reader** | Upload a PDF (up to 20 MB) to a topic, or just as general reading. It's saved in your browser. Zoom, use the keyboard to turn pages, and it opens again where you stopped. |
| **AI Study Buddy** | **Explain simply** gives you about 5 short points about the page. **Quiz me** asks 3 multiple-choice questions and saves your score. **Read aloud** reads the explanation to you. If a page is only a scanned picture with no text, it tells you instead of asking the AI. |
| **Dashboard** | Everything at a glance: overall progress, focus time today and this week, your study streak, quiz average, pages read, progress by week, what's coming up next, and a study calendar of the whole year. |
| **Review** | Quiz questions you get wrong come back on the Dashboard after 1 day, then 3, then 7. Get one right on the 7-day review and it's learned. No AI needed. |
| **Exam date** | Add an exam date to a roadmap and the Dashboard counts down to it. Fall behind and **Catch up** spreads your unfinished topics over the weeks that are left. |
| **Demo data** | One click fills the app with a sample plan so you can look around before making your own. One click clears it again. |
| **Settings** | Timer lengths, theme, AI language, the easy-to-read font, large text, your own AI key, backup and restore, and a reset button. |

PowerPoint files don't work, because free hosting can't convert them. Save the file as a PDF first and upload that.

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

## How it's built

A few decisions that took the most thought, and where to find them.

- **A timer that can't drift.** Browsers slow down `setInterval` in background tabs, so counting ticks loses minutes. The timer saves the moment a phase ends and works out what's left from `Date.now()` every time it draws. It survives a refresh, a sleeping laptop and a second tab. See [`timer.js`](public/js/timer.js).
- **Progress you have to earn.** A page counts as read only after 5 seconds on it, so flicking through a PDF doesn't fake progress. Pages roll up into the PDF's %, then the topic, the week and the whole roadmap. See [`viewer.js`](public/js/pages/viewer.js) and [`progress.js`](public/js/progress.js).
- **Review on a schedule.** Missed quiz questions come back after 1, 3 and 7 days, the spaced practice that research rates among the best ways to remember. The rules are plain functions in [`plan.js`](public/js/plan.js) with their own tests, and the questions are saved on the quiz they came from, so no database change was needed.
- **Private because there's no server to leak.** Roadmaps, PDFs and progress live in IndexedDB in your browser, behind one small wrapper ([`db.js`](public/js/db.js)). There are no accounts and no database. The only thing that leaves the device is the text of one page, and only when you press an AI button.
- **AI that's taught, then checked.** Each action has its own prompt with the exact JSON shape and a worked example ([`prompts.js`](api/prompts.js)). The server pulls the JSON out of the reply, validates every field and asks once more if it's wrong. The browser checks it again before saving. A plan is never made up behind your back.
- **It says no when it should.** Gibberish goals get a polite refusal from the model itself (`unclear_goal`), and rude goals are caught before any AI call by a filter that knows Hinglish, Indian-language swear words and disguises like `$h1t`. Neither one uses up your daily requests. See [`ai.js`](api/ai.js).
- **One free key shared fairly.** The server limits each IP and everyone together to stay under OpenRouter's free tier, each browser gets 15 requests a day, and every answer is cached so a page is never sent twice.
- **Locked down by default.** A strict Content-Security-Policy (no inline scripts, same origin only), and an AI endpoint that only accepts three actions, eight languages and 4,000 characters, so it can't be used as an open proxy.
- **No build step.** Plain HTML, CSS and ES modules. The libraries are copied into `public/vendor` and committed, so what's in the repo is exactly what's served.

## Getting started

You need Node.js 18 or newer.

```bash
git clone https://github.com/rithvikprasanth/Kalpuna.git
cd Kalpuna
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
2. **Add New, then Project**, and import `Kalpuna`.
3. Framework preset **Other**, no build command, output directory **public**.
4. Add `OPENROUTER_API_KEY` and `OPENROUTER_MODELS` as environment variables.
5. **Deploy.** Every push to `main` redeploys automatically.

`vercel.json` sets the output directory, the security headers, and a 60-second limit for `api/ai.js` (the function stops waiting for OpenRouter after 55 seconds).

## Try it in 5 minutes

In a hurry? Press **Explore with demo data** on the Dashboard or Roadmap page. It loads a half-finished Physics plan with a PDF, focus time, quiz scores, a question to review, an exam date and a week to catch up on, and **Clear demo data** removes it without touching anything of yours.

1. Go to **Roadmap** and make a new one: "Learn Python basics", Beginner, 5 hours a week, 3 weeks. Tick a topic and watch its week fill up.
2. Press **Study** on a topic and the timer starts. Refresh the page and notice the timer hasn't lost any time.
3. Open **Study Material** and upload a PDF. Stay on a page for 5 seconds and it turns green in the page map. Flick quickly through a few others and you'll see they don't count.
4. Press **Explain simply**, then **Read aloud**. Then press **Quiz me** and answer the 3 questions.
5. Open **Focus Blocks**, add a block for later today, switch to the week view and press **Start**.
6. Finish on the **Dashboard**, then try the dark theme, the easy-to-read font and Export in **Settings**.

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
tests/plan.js           review schedule and catch-up checks
.github/workflows/ci.yml   runs npm run smoke on every push and pull request
docs/                   logo and the screenshots in this README
```

## Contributing

Ideas and fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the project, the conventions to follow and good first issues.

## License

[MIT](LICENSE)
