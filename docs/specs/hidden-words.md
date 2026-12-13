# Spec: hidden words

**Status:** proposed

## Goal

Take a word out of practice and out of every figure, without losing what is
known about it. Words are hidden and unhidden on the words page.

## Behaviour

A hidden word:

- is never asked, whether it is due or new;
- is left out of every figure on the start page: words to review, attempts,
  share correct and words learned;
- is never a wrong option in multiple choice;
- is still accepted when typed as a synonym of another word.

Nothing is deleted. Unhiding restores the streak, review date and attempt
history, so a word whose review date has passed is due at once. Any word can be
hidden, including a skipped one, which is skipped again once unhidden.

## Words page

- The expanded word has a **Hide** button, or **Unhide** if it is hidden. There
  is no confirmation, as it can be undone.
- A new **Hidden** filter, after Skipped, lists hidden words with their stats.
  Their status reads "Hidden".
- All other filters, their counts and their search results leave them out.
  Level and search work within Hidden as elsewhere.
- After hiding or unhiding, the word leaves the current list and the counts
  update. If saving fails, it stays and an error is shown.

## Data and API

- A new table, `hidden (word_id)`, with `CREATE TABLE IF NOT EXISTS`. It is safe
  on an existing database, and re-importing words does not touch it.
- `PUT /api/words/:id/hidden` with JSON `{ "hidden": true | false }`. Repeating
  it changes nothing. An unknown word is a 404.
- `status=hidden` is accepted by `GET /api/words`, and `counts` gains `hidden`.
- An answer that arrives for a hidden word (a late retry) is still recorded. It
  counts once the word is unhidden.

## Not included

Hiding during practice, bulk hiding, and changing the "500 words per level" hint
under the level buttons on the start page.

This makes the [words page](words-page.md), until now read-only, able to change
one thing.
