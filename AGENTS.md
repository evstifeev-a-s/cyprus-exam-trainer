# AGENTS.md

Trainer for the exam on knowledge of Cyprus (culture and current affairs), in Russian: cards «Greek key → answer»,
a plan adapted to the exam date, «Связки», «Верно или нет», a word list, past exams, people, a map. This file is for
any agent; `CLAUDE.md` only imports it. Decisions: `docs/DECISIONS.md`. UI words → code: `docs/GLOSSARY.md`.

## Operator

The operator reads nothing in this repository; whatever he needs goes into the chat reply. Reply in Russian, terse, plain language (gloss each term once, every number with its unit and meaning), no sycophancy.

**This repository is public, and GitHub Pages serves the whole `main` branch** (root, Jekyll build): every pushed
file, docs and `work/` included, is readable by anyone. The trainer is de-personalised for sharing: never add personal
data, names, results or local paths.

## Where it lives

- Site: https://evstifeev-a-s.github.io/cyprus-exam-trainer/ — `index.html`, progress in the browser's
  `localStorage` (first-party, survives closing the browser, also on iPhone). The page has `noindex`.
- claude.ai artifact: `work/artifact.html` — the same code in the artifact wrapper; progress in each viewer's Claude
  account (`db`, `data/users/<id>/progress`). Find its URL with the Artifact tool's `list` (title «Кипр: тренажёр к
  экзамену») and always update that URL in place: people already have the link.
- A third copy in the operator's vault: `_attachments/cyprus-culture-exam/shpargalka.html` (opened as a file).
- Site and artifact progress are separate.

## Source of truth and edit procedure

There is no build: the source is the finished pages. The original split sources were lost on 2026-11-20. Every change
is a replace script applied to all three pages.

1. Write `work/patch_<name>.js` like `work/patch_fqpre.js`: `[old, new]` pairs, each `old` must be found exactly once
   in each file, otherwise the script fails. For blocks that get replaced again, use markers (as `sections:start` /
   `sections:end` in `work/patch_sections.js`).
2. `node work/patch_<name>.js index.html work/artifact.html <vault>/_attachments/cyprus-culture-exam/shpargalka.html`.
3. Test without a browser on `index.html` and `work/artifact.html`: `node work/test_fqpre.js <page>`,
   `node work/test_alt.js <page>`, `node work/test_sections.js <page>` (each runs the page's script against a stub
   page). New behaviour gets its own `work/test_<name>.js`.
4. Look at it in the browser at phone width (see Preview).
5. Publish: the site by pushing `index.html` to `main`; the artifact by publishing `work/artifact.html` to its URL.

`work/*.before-*.html` are copies of the three pages taken before earlier patches.

## Data pipelines

- Card fields are documented in the comment above `const DATA` in the page script. Links between data and cards go by
  the text of `q`, never by index.
- Other wordings: `work/alt/build_alt.js` → `work/alt/alt.json` → `node work/patch_altdata.js <pages>`. `aq` is shown
  under the key at once and must not contain the answer; `aa` is shown under the answer.
- New cards: `work/verify/cards.json` → `node work/patch_newcards.js <pages>` (a rerun changes nothing).
- «Экзамены», «Лица», «Карта»: code in `work/sections/`; data in `work/exams/exams-ru.json`, `work/people/people.json`,
  `work/map/` (`cyprus-map.json`, `places.json`); `node work/patch_sections.js <pages>` embeds them.
- Map data: Python in `work/map/scripts/` (`build_map.py` → `cyprus-map.json`, `resolve.py` → `places.json`; fetchers
  cache raw data in `work/map/raw/`). Needs `numpy` and `shapely`; the venv `work/map/.venv` is not in git.
- `work/verify/*.md` are fact-check records: leave them as they are.

## Content rules

- Source of recent exams: the Hallouminati app (section «Экзамены»). It needs the operator's sign-in, and the browser
  pane does not keep it between sessions: ask him to sign in each time. Leaf through quizzes without answering.
- Exam questions are quoted verbatim; translations, explanations and mnemonics are our own. Do not copy Hallouminati
  photos or hooks.
- Keep cue words such as ΓεΣΥ in the key.
- Nothing shown before the answer may reveal it: the key, `aq` lines, the full Greek question, the word popup (in
  hidden-answer modes it warns first and translates only on a second tap).
- A new card covers the class of question, not one fact (which euro notes exist, not "there is no €150 note").
- Hooks («Зацепка», field `z`): only apt ones (sound, the meaning of the Greek word, a rule for trap pairs); no new
  facts; no jokes about war, victims or religion.
- The plan only advises: every step stays available at any time.

## Preview

`.claude/launch.json` → `cyprus-trainer`: a static server on port 8766 from the repo root; open `/` (site) or
`/work/artifact.html`. A server is needed because the built-in browser does not open a file over 500 KB via
`file://`. The preview tool may report a different port; the server listens on 8766.

## Git

- Commit with the GitHub noreply address already set in this repo's local git config, never with the global
  address: commit e-mails are public here.
- Commit messages in English.
