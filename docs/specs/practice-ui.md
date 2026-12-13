# Spec: practice UI

**Status:** agreed

## Goal

Short practice sessions on a phone, often one-handed, over a fixed Spanish word
list, with spaced repetition deciding what comes up.

## Decisions

**Words**

- A fixed list of 5,000 ranked words in `dictionary.json`, supplied by the
  owner. There is no way to add or edit words in the app.
- The file is not ours to redistribute. It stays out of git and the container
  image, and is loaded into the database separately. Tests use a small made-up
  sample.
- Each entry has `rank`, `word`, `pos`, `definition`, `example_es`,
  `example_en`, `freq_genre`, `freq_web` and `registers`.
- Ten levels of 500 by rank. The owner chooses the active levels; new words
  come from them, most frequent first.
- Nouns are shown with an article derived from `pos`: `nm` el, `nf` la,
  `nf (el)` el, `nm/f` el/la. `nc` and `nmf` nouns are shown without an
  article, and none is expected in a typed answer.
- Words whose definition is only a grammar note, such as `se` ("reflexive
  marker"), are skipped.
- A one-off import script, run from the owner's machine, loads the file into the
  production database. Its details belong to the deployment work.

**Session**

- Length: 5, 10 or 20, or a custom number. The last choice is remembered.
- Due reviews come first; new words fill the rest.
- With nothing due, Start gives a session of new words from the active levels.
- A missed word returns at the end until answered correctly. The score counts
  first attempts only.
- It ends with a summary: score and missed words.

**Questions**

- Modes: multiple choice, typing, or mixed. In mixed, new and weak words are
  multiple choice and stronger words are typed.
- Direction is progressive: Spanish to English at first, English to Spanish
  once the word is known.
- The example sentence and its translation appear after answering.
- When typing, about half the words share a meaning with another. The question
  shows the meaning with the English example sentence as a hint. Another word
  with the same meaning is accepted, and the expected word is shown.

**Scheduling**

- A word is "strong", and typed in mixed mode, after two correct answers in a
  row.
- Review gaps are 1, 3, 7, 14 and then 30 days. A miss starts the word over.

**Grading typed answers**

- A missing accent or article is correct, with the right spelling shown.
- A one-letter typo gets one retry.
- Buttons for á é í ó ú ñ ü sit under the input.

## Look and layout

- Light only, white background, deep indigo accent (`#3730a3`), generous space.
- Spanish words and prompts in Literata; controls in Figtree. Both are bundled
  with the app, not loaded from Google.
- Designed for a 360 to 430 px wide screen. Wider screens get the same single
  column, centred.
- Main actions sit low, within thumb reach. On the typing screen they sit high
  enough to stay above the on-screen keyboard.
- Touch targets are at least 44 px. Right and wrong are stated in words, not by
  colour alone.
- Desktop keyboard: 1 to 4 pick an option, Enter checks and continues.
- Installable to the home screen (web app manifest and icons). No offline use.

## Not included

Audio, progress statistics beyond the [start page
metrics](start-page-metrics.md), streaks, dark theme, offline use. A read-only
word browser was added later: [words page](words-page.md).

## Dependencies

Progress is stored on the server, so this needs a database schema and API. The
password login in `docs/architecture.md` must exist before any public
deployment and is not designed here.
