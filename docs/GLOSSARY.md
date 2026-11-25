# Glossary: the operator's words → code

Card fields are documented in the comment above `const DATA` in the page script.

| Operator's word (Russian) | Identifier(s) | Meaning |
|---|---|---|
| «шпаргалка», «тренажёр» | `index.html` (site), `work/artifact.html` (claude.ai) | The whole trainer |
| «Вспомнить» | view `train` | Card sessions: recall, then check |
| «Верно или нет» | view `check` | True-or-false checks |
| «Экзамены», «Лица», «Карта» | views `exams`, `people`, `map`; `work/sections/` | Past exams, officials, map quiz |
| «Список» | view `list` | All cards with search |
| «Связки» | view `links` | Groups of cards sharing a year, place or entity |
| «Слова» | view `words` | Own word list, filled from the long-press popup (`wpop`) |
| «Как учить» | view `how` | How the trainer works, for any learner |
| «Главные карточки» | `it.main`: not `off`, and either not marked `n` or marked `p:1` | Core cards, learned first |
| «Дополнительные» | `!it.main && !it.off` | Learned after the core ones |
| «Пары-ловушки» | section with `x:1` (`it.off`) | Trap pairs, outside the plan, only in «Список» |
| «Зацепка» | card `z` | Short mnemonic phrase under the answer |
| «Полный вопрос по-гречески» | card `fq` (translation `fr`); buttons `fFqBtn`, `cFqBtn` | Full exam question, hidden until asked |
| строки «или», «другие формулировки» | card `aq` (under the key), `aa` (under the answer) | Other wordings of the question and the answer |
| «сверить» | card `v` | Changeable fact to re-check before the exam |
| «Накануне экзамена», «Утро экзамена», «Связки перед экзаменом» | plan steps | Last-day and exam-morning passes |
