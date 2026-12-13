# Spec: words page

**Status:** agreed

## Goal

An admin page to check the current state of every word, reached from the start
page. It only reads, except for [hiding words](hidden-words.md).

## Page

- An "All words" link on the start page opens it. It has a link back.
- Its address is `#/words`, so reload and the back button work without a router
  library.
- Titled "Words". Same single column and look as the practice screens.

## Status

Each word has one status:

| Status   | Meaning                                       |
| -------- | --------------------------------------------- |
| Skipped  | Never practised: its definition is only a note |
| New      | No answer yet                                 |
| Learning | Answered, fewer than 2 correct in a row       |
| Learned  | 2 or more correct in a row                    |

"Due" is a filter rather than a status: a learning or learned word whose review
date is today or earlier. "Learned" and "due" match the start page figures.

## Finding words

- **Status:** All, New, Learning, Learned, Due, Skipped. Each shows its count.
- **Level:** all, or one of the ten. The counts follow the chosen level.
- **Part of speech:** noun, verb, adjective, adverb, pronoun, number,
  preposition, conjunction, interjection, article. Every noun code counts as a
  noun. Several can be on at once, and a word matches any of them; none on means
  all. The counts follow the chosen parts of speech, as they do the level.
- **Search:** part of the Spanish word or the English definition, ignoring case
  and accents (so `ano` also finds `año`).
- Filters combine. Words are listed by rank, 50 at a time, with "Show more".

## What a word shows

- **In the list:** rank, word with its article, translation and status.
- **On tapping it:**
  - Level and part of speech.
  - Spanish and English example sentences.
  - Next review date and correct answers in a row.
  - Attempts, share correct (rounded down) and last answered date.

A value that does not exist shows a dash. Attempts were not recorded before the
start page metrics, so an older learned word can show none.

## API

`GET /api/words?today=&status=&level=&pos=&q=&offset=`, where `pos` is a
comma-separated list, returns the 50 words from
`offset`, the number that match and the count for each status. Nothing new is
stored, and the schema does not change.

## Access

There is no separate admin login. The page is covered by the app's password
login once that exists, and like the rest of the app must not be public before
then.

## Not included

Editing, resetting or skipping words (hiding came later), other sort orders, export and charts.

This adds the word browser that the [practice UI](practice-ui.md) spec left out.
