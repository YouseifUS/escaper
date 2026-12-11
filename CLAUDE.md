# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Escaper: a static, no-server website for listening to voice recordings of courses the owner studies. Plain HTML/CSS/JS plus one Python build script. No package manager, no tests, no linter. Published with GitHub Pages from `main` of `YouseifUS/escaper` at https://yousef-mojahid.me/escaper/ (public).

## Commands

```sh
python3 build.py            # scan course folders, convert audio, rewrite data.js (needs ffmpeg + ffprobe)
open index.html             # view locally; works from file://, no server needed
node --check assets/app.js  # quick syntax check after editing the script
```

Publish: `git add -A && git commit && git push`. Pages refreshes in a minute or two.

This repo's `.git/config` resets `credential.helper` and uses `!gh auth git-credential`, so a plain `git push` goes through the GitHub CLI login and skips the macOS Keychain. The Keychain failed with `fatal: failed to get: -128`. If pushing fails, check `gh auth status`.

## Usual request: "upload lecture N"

The owner drops a file like `courses/Linear Algebra - MIT/6- Column Space and Null Space.ogg` into a course folder. Run `python3 build.py`. Check the new `course.json` entry got the right lecture tag. Then commit the `.ogg`, `course.json`, `data.js` and the new `media/<slug>/*.m4a` together and push. Past commits use the message `Add recording N: <title>`.

## Architecture

**Build (`build.py`)**: every folder in `courses/` holding audio is a course (skips dot-folders).
- `courses/<Course>/course.json` is the source of truth for course info and per-record `title`, `lecture`, `recordedAt`, `bytes`. Records also carry `notes` and `reviewed`, which the UI no longer shows. It is created on the first run from `PRESETS`. After that the build only appends new records and fills missing fields. It never overwrites existing values, so hand edits there are safe.
- New records get the file stem as title. They are auto-tagged with the lecture whose leading number matches the file name (`lecture_from_name`).
- A new file whose byte size matches a vanished entry counts as a rename, and its metadata moves over.
- `recordedAt` comes from WhatsApp-style file names, otherwise from the file mtime. Records are numbered `n` by recording time.
- Each recording gets a mono 40k AAC copy at `media/<slug>/<YYYY-MM-DD_HH-MM-SS>.m4a`. Stale copies are deleted. Originals are never modified.
- Writes `data.js` as `window.SITE = {...}` with durations and 160 waveform `peaks` per record. It is generated: never edit `data.js` by hand.
- `stamp_pages()` rewrites the `data.js` and `assets/*.js|css` links in every `*.html` to `?v=<content hash>`. GitHub Pages caches files for 10 minutes, so a changed file needs a new URL to show up at once. After editing `app.js`, `style.css`, `fonts.css` or `roadmap.js`, run `python3 build.py` before committing so the links pick up the new hash.

**Frontend**: `index.html` (home) and `course.html?c=<slug>` (course page) both load `data.js`, then `assets/app.js`. `app.js` is one IIFE that switches on `<body data-page>`. Shared helpers come first, then `renderHome`, `renderCourse` and `createPlayer`.
- Per-browser state lives in localStorage: `pos:<slug>:<id>` (playback position), `done:` (finished), `last:<slug>` (last played), and `pref:sort` and `pref:speed`.
- No notes, "reviewed" marks or review filters: there is no sign-in, so the owner removed them. Each record row has play and download only; the waveform shows progress and is not clickable. The player has a close button (and `Esc`) that stops playback and hides the bar.
- `bookmarkOf()` decides the "Pick up here" recording. It drives the home card resume line, the Flare spine capsule and the marker in the record row.
- `roadmap.html` (`data-page="roadmap"`) renders `window.ROADMAP` from the hand-edited `assets/roadmap.js`. It is not generated, needs no build, and shows no progress by the owner's choice. `routeHTML()` draws one capsule per topic. Capsules are grey, or lime when a topic's `course` slug exists in `SITE`. The home page shows the same route as a strip (`renderRoadmapStrip`).
- The player plays the `.m4a` (`src`) and falls back to the original (`original`) on error. It saves position every 2 seconds and auto-advances in the visible list order.

## Design rules (keep when editing)

- **Listener-only pages.** The site shows no maintainer instructions, build commands, export or rename tools. The owner asked for this. Titles and lecture tags are changed in `course.json` and rebuilt. Setup docs belong in `README.md` only.
- **Signal theme** (from the owner's design PDFs). Tokens are at the top of `assets/style.css`: carbon `#0F0F0D` background, graphite `#1C1C19` surfaces, seam `#2E2E29` borders, bone `#F3F3EE` text, ash `#8F8F86` muted text. Acid lime `#D7FF3D` is the only action and progress color. Flare `#FF6A3D` means "live" only (playing now, pick up here). Dark only.
- **Type**: Unbounded for headings, Manrope for body, Space Mono only for numbers and times. Fonts are self-hosted woff2 in `assets/fonts/`, declared in `fonts.css`, so the site works offline.
- **Icon**: E-Exit. `assets/icon.svg` is the source. `icon-32/96/180.png` were rendered from it with headless Chrome (180 is full-bleed, for apple-touch). Re-render them if the SVG changes.
- The course `color` field in course.json and `PRESETS` is no longer used by the UI.
- The owner wants to preview design changes locally before anything is pushed. Open the page for them and ask before committing.
- For visual checks, take headless Chrome screenshots (`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --screenshot=... --window-size=W,H`). Below about 500px wide, headless crops the page, so wrap pages in a 390px `<iframe>` instead. Use `--force-prefers-reduced-motion` so the reel's load animation doesn't freeze the capture.
