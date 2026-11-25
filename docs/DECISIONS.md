# Decisions

Operator decisions about the trainer, newest first. Quotes are his own words, verbatim.

## 2026-11-21 — Sections «Экзамены», «Лица», «Карта», as in Hallouminati

- Decision: the 6 latest exams, a section on the main officials and a map section, mirroring Hallouminati. Exam
  questions are verbatim; translations, explanations and mnemonics are our own; no copied photos or hooks.
- Why: to train on the same material, in the same form, as the source app.
- Operator's words: «Так же добавь 1 в 1 как в халлуминати: * 6 последних экзаменов * раздел с главными лицами * раздел с картами»
- Supersedes: —
- Enforced in: `work/sections/`, `work/patch_sections.js`, `work/test_sections.js`.

## 2026-11-21 — New cards cover the class of question

- Decision: cards for the November 2026 topics are written to answer the whole class of question, not one fact
  (which euro notes exist, not "there is no €150 note").
- Why: the next exam may ask the same thing about another value.
- Operator's words: «Да, добавь, но умнее (к примеру, "купюры 150 € не бывает" бессмысленный вопрос, что если потом спросят про 250? Нужно добавить какие купюры бывают, вероятно) и перепроверь, что не проверял.»
- Supersedes: —
- Enforced in: `work/verify/cards.json`, `work/patch_newcards.js`.

## 2026-11-21 — Other wordings go on existing cards

- Decision: other wordings of a question (`aq`, under the key at once) and of an answer (`aa`, under the answer) are
  added to the existing cards instead of new cards. `aq` must not contain the answer.
- Why: the November 2026 exam repeated old questions in new words.
- Operator's words: «для этого не нужны новые карточки, просто улучшить имеющиеся»
- Supersedes: —
- Enforced in: `work/alt/build_alt.js`, `work/patch_alt.js`, `work/patch_altdata.js`, `work/test_alt.js`.

## 2026-11-21 — The full Greek question can be opened before the answer

- Decision: under the short key, a button «Полный вопрос по-гречески» opens the full question without revealing the
  answer. The full question stays hidden until asked for.
- Why: sometimes the key alone does not say what is asked.
- Operator's words: «Так полный вопрос должен быть скрыт, просто я хочу иметь возможность посмотреть его до ответа»
- Supersedes: —
- Enforced in: `work/patch_fqpre.js`, `work/test_fqpre.js`.

## 2026-11-20 — The plan advises and never blocks

- Decision: every plan step («Главные карточки», «Дополнительные», «Связки перед экзаменом», «Верно или нет»,
  «Накануне экзамена», «Утро экзамена») opens at any time. Cards learned on the last evening come back the next
  morning instead of being hidden until after the exam.
- Why: the learner knows their own progress better than the method does.
- Operator's words: «Я лучше понимаю свой прогресс, и хочу всегда иметь возможность изучать карточки и переключаться между "Главные карточки", "Дополнительно", "Связки перед экзаменом", "Верно или нет", "Накануне экзамена" и "Утро экзамена", не блокируй выбор»
- Supersedes: steps locked close to the exam.
- Enforced in: plan code in `index.html` / `work/artifact.html`.

## 2026-11-20 — Trap pairs out of the plan

- Decision: «Пары-ловушки» no longer come up in sessions; they stay in «Список».
- Why: right before the exam they confused more than they helped.
- Operator's words: «Убрать из плана»
- Supersedes: —
- Enforced in: section flag `x:1` in `DATA` (`it.off`).

## 2026-11-20 — A public site next to the claude.ai artifact

- Decision: the trainer is also published as a plain GitHub Pages site (public repo, `noindex`, commits with the
  GitHub noreply address). The claude.ai artifact stays and keeps progress in each viewer's Claude account.
- Why: inside a claude.ai artifact, every iPhone browser (WebKit) treats the page as a third-party frame and wipes its
  storage when the browser closes; progress was lost this way on 2026-11-19. A first-party site keeps it.
- Operator's words: «Но потеря прогресс произошла на chrome» «Выложи на сайт, GitHub»
- Supersedes: 2026-11-18 "device memory is enough" as the only storage.
- Enforced in: `index.html` (`noindex`), repo-local git config, `work/artifact.html` (`db`).

## 2026-11-18 — No sync between devices

- Decision: progress stays in the device's browser; no cross-device sync.
- Why: one device per learner is enough. It meant "no sync needed", not "losing progress is acceptable" (see 2026-11-20).
- Operator's words: «Мне не нужно сохранять между устройствами, мне достаточно общей памяти на устройстве/браузере»
- Supersedes: —
- Enforced in: —

## 2026-11-18 — Adaptive plan; de-personalised trainer

- Decision: the plan adapts to progress and the days left to the exam date, which each learner sets. Nothing personal
  stays in the trainer.
- Why: the trainer is shared with other people.
- Operator's words: «Можно ли сделать адаптивный план.» «сделай тренажёр обезличенным - во-первых, я хочу им поделиться с другими»
- Supersedes: a fixed personal schedule.
- Enforced in: plan code; exam date in settings.

## 2026-11-18 — Hooks: apt mnemonic phrases

- Decision: a short hook («Зацепка») under the answer, where an apt one exists, without overloading the screen. Only
  apt hooks; no new facts; no jokes about war, victims or religion.
- Why: memorable phrases help recall before the exam.
- Operator's words: «смешные/запоминающиеся мнемофразы, где сможешь подобрать и они будут меткими»
- Supersedes: —
- Enforced in: card field `z`.

## 2026-11-18 — Long press on a word shows its translation

- Decision: a long press on any word on any page shows its translation and synonyms, and can add it to «Слова» for
  review. Where the answer is still hidden, the popup warns first.
- Why: names have several variants (the mouflon has several).
- Operator's words: «долгим нажатием на слово показать конкретно его перевод + синонимы»
- Supersedes: —
- Enforced in: word popup `wpop`, view `words`.

## 2026-11-17 — Cue words stay in the key; the answer shows the full question

- Decision: cue words such as ΓεΣΥ are never dropped from the key; the revealed answer shows the full question with
  its translation.
- Why: without them it was sometimes unclear what was meant.
- Operator's words: «если есть слова подсказки (типа ГЕСИ) в вопросах, то их не стоит опускать»
- Supersedes: —
- Enforced in: card fields `q`, `fq`, `fr`.

## 2026-11-17 — «Связки»: cards that share an entity

- Decision: a section that groups cards sharing a year, a city or another entity. 2026-11-19: the links can be opened
  from a card's answer, without overloading the screen.
- Why: many questions and answers hang on the same year or place.
- Operator's words: «я бы хотел иметь раздел в котором быстро могут это посмотреть» «Не хватает на карточки в просмотре ответа возможности посмотреть связки, добавь, но не перегружай интерфейс»
- Supersedes: —
- Enforced in: view `links`.

## 2026-11-17 — Built on the operator's cheat-sheet method

- Decision: the trainer grows out of his cheat sheet «Greek key → answer», refreshed with recent exams and improved
  with the most reliable research on fast memorisation.
- Why: the approach had already worked for him.
- Operator's words: «Вот такая шпаргарка была. Актуализируй и исследуй как улучшить, операясь на наиболее надёжные исследования в быстром запоминание информации»
- Supersedes: —
- Enforced in: —
