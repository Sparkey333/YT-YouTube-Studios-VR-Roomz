# YT Studio OS — YouTube Studios VR Roomz

**A complete, offline-first operating system for running a YouTube channel for a full year.**
One static web app. No build step to run it, no server, no accounts, no network calls.
Open `index.html` and start.

---

## What was here before

This repository started as a placeholder: a two-line `README.md` and an unmodified
Apache-2.0 `LICENSE`, on a single `Initial commit`. No code, no assets, no docs.
The only real signal was the name — *YouTube Studios VR Roomz* — so the immersive /
virtual-studio angle is carried through as the flagship channel concept, and the app
itself is themed as a studio control room.

Everything below is new.

## What is here now

| Module | What it gives you |
| --- | --- |
| **365-Day Plan** | 52 weeks × 7 days of specific daily work — research, filming, editing, SEO, posting — grouped into four phases. Every day has timed tasks, the exact posts to make, a lesson, and a deliverable. Tick them off; progress is saved. |
| **Video Playbook** | The 12-stage process for making *one* video from scratch, every time: idea → packaging → research → script → prep → record → ingest → edit → art → metadata → publish → analyse. Each stage has steps, a pass/fail gate, pitfalls with their real cost, and pro moves. Includes a same-day fast track and a Shorts variant. |
| **Top 5 Channel Concepts** | Five startable-today concepts spanning different budgets, skills and on-camera comfort — each with audience, format stack, first 10 video titles, title formulas, thumbnail system, monetisation path, risks, and 30/90/365-day milestones. Plus a 60-second chooser quiz that ranks them for you. |
| **Research & SEO Lab** | How demand actually arrives (search / browse / suggested / shorts feed), a step-by-step research run, free research sources, ~20 title formulas, thumbnail rules, and four interactive tools. |
| **Distribution** | The focus doctrine (one home, two satellites), a per-platform playbook for YouTube, Shorts, X, Instagram, TikTok, newsletter, Reddit, LinkedIn and more, a repurposing matrix that turns one video into a dozen assets, a weekly posting grid, and a launch-day timeline. |
| **Gear & Toolkit** | Four budget tiers from phone-first upward, software options per job, room treatment that actually works, 360/immersive capture notes, file naming and 3-2-1 backup, and where AI genuinely saves time. |
| **Templates** | Copy-paste scripts, hook bank, description template, shot list, editor brief, sponsor outreach email, media kit outline, review docs and more. |
| **Video Tracker** | Log every video with views, CTR, average view duration and subs. After ten entries it tells you what *your own* data says — which is worth more than any general advice, including this app's. |

### By the numbers

| | |
| --- | --- |
| Days in the plan | 365 across 52 weeks and 4 phases |
| Planned work | 519 hours, averaging ~85 min/day |
| Production stages | 12, with 5 go/no-go gates |
| Channel concepts | 5, each with its first 10 video titles |
| Title formulas | 22 |
| Thumbnail rules | 15, plus a weighted 10-point scorecard |
| Platforms covered | 12 |
| Templates | 20 |
| Dependencies | 0 |

### Interactive tools

- **Title builder** — pick a formula, fill the slots, get a live character-count verdict.
- **Thumbnail scorecard** — weighted checklist that scores a thumbnail before you publish.
- **Description builder** — assembles a full description from editable blocks.
- **Retention doctor** — pick your CTR / retention symptom, get the fix and the "do not".
- **Repurpose checklist** — tick off each derived asset per video.
- **Chooser quiz** — ranks the five concepts against your situation.
- **Command palette** — <kbd>Ctrl</kbd>+<kbd>K</kbd> (or <kbd>/</kbd>) to search every day, stage, template and platform.

---

## Running it

### Offline, from disk
Download or clone the repo and open `index.html` in any modern browser. Everything works
— the content ships as a plain script rather than fetched JSON precisely so `file://`
loads work. Most browsers will also persist your progress.

### Offline, as a single file
`dist/yt-studio-os.html` is the entire app — styles, scripts and all content — in one
self-contained file. Email it to yourself, drop it on a USB stick, or open it on a phone.

### Online, installable
Serve the folder over http and the service worker caches everything for offline use:

```bash
npx http-server . -p 8080     # or: python3 -m http.server 8080
```

Then open `http://localhost:8080` and use **Install app** in the sidebar.

### On GitHub Pages
Settings → Pages → deploy from branch → root. `index.html` sits at the repository root,
so it works with no configuration.

### On paper
Every page prints cleanly. Open the 365-Day Plan, hit **Expand all**, then print to PDF.
The Markdown mirrors in [`docs/`](docs/) are readable directly on GitHub.

---

## How it is built

```
index.html                  app shell (root, so GitHub Pages works unconfigured)
manifest.webmanifest        PWA manifest
sw.js                       service worker - cache-first app shell
assets/
  app.css                   design system: tokens, components, dark + light, print
  core.js                   storage, router, components, command palette, PWA
  views-plan.js             dashboard, 365-day plan, day detail
  views-guide.js            video playbook, concepts, templates, toolkit
  views-growth.js           SEO lab, distribution, tracker, settings
  data/bundle.js            GENERATED - all content, compiled from /content
  icon.svg, icon-512.png    generated app icons
content/                    SOURCE OF TRUTH - plain JSON, edit these
  concepts.json  playbook.json  seo.json  distribution.json
  toolkit.json   templates.json  plan/weeks-*.json
docs/                       GENERATED - Markdown mirrors of the whole guide
dist/yt-studio-os.html      GENERATED - the entire app as one portable file
tools/
  build-data.mjs            content/*.json  ->  assets/data/bundle.js (+ validation)
  build-docs.mjs            content/*.json  ->  docs/*.md
  build-single.mjs          everything      ->  dist/yt-studio-os.html
  make-icons.mjs            draws the PNG icons with zero dependencies
  smoke.mjs                 headless Chromium walk of every route
```

**No dependencies.** No `package.json`, no `node_modules`, no framework, no CDN.
The build tools are plain Node scripts using only the standard library.

### Editing the content

The guide text lives in `/content` as ordinary JSON. Change a day, add a template,
rewrite a stage, then rebuild:

```bash
node tools/build-data.mjs     # validates and compiles the bundle
node tools/build-docs.mjs     # refreshes docs/*.md
node tools/build-single.mjs   # refreshes the single-file build
```

`build-data.mjs` verifies that all 52 weeks and 365 days are present with no gaps or
duplicates, normalises weekdays, and reconciles each day's minutes against its tasks.

### Testing

```bash
node tools/smoke.mjs          # walks every route over http://, file:// and the single file
node tools/smoke.mjs --shots  # also writes screenshots to .shots/
```

---

## Your data

Progress, notes, checklists and tracker rows are stored in your browser's
`localStorage` under a single key. There is no server, no analytics and no telemetry
of any kind. **Settings → Export backup** writes a JSON file you can import on another
machine. Clearing site data wipes it, so export before you do.

## A caveat worth repeating

Platform mechanics, limits and features change constantly. Every number in this guide —
CTR ranges, retention targets, sponsor rates — is **directional orientation, not a
target**, and the specs are durable rules of thumb rather than a spec sheet. Verify
anything you are about to rely on against the platform itself, and compare each video
to your own last ten rather than to a stranger's screenshot.

## License

Apache License 2.0 — see [LICENSE](LICENSE).
