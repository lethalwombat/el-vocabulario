# Spec: start page metrics

**Status:** agreed

## Goal

The start page shows, at the top, how much has been practised and learned.

## Metrics

All-time, over every level.

| Label         | Definition                                                |
| ------------- | --------------------------------------------------------- |
| Attempts      | First answers to a question. Retries of a miss don't count |
| Correct       | Share of those attempts that were right                   |
| Words learned | Words with 2 or more correct answers in a row             |

- "Right" means what it does for the session score: a missing accent or
  article and a synonym are right, and a typo retry is part of the same attempt.
- A later miss removes a word from "words learned" until it has 2 in a row again.
- The percentage is rounded down, so 100% means no misses. With no attempts it
  shows a dash.

## Data

- A new `attempts` table, one row per attempt: `word_id`, `correct`,
  `answered_on`. It is added with `CREATE TABLE IF NOT EXISTS`, so existing
  data is untouched.
- An attempt is written in the same transaction as the progress update. A
  result that is sent twice is counted once.
- "Words learned" is counted from `progress`; nothing new is stored for it.
- Answers given before this change were not recorded, so attempts and the
  percentage start from zero. "Words learned" includes existing progress.

## API and screen

- `GET /api/summary` also returns `attempts`, `correct` and `learned`.
- Three figures in one row under the app name, above the heading. Start stays
  on screen on short phones.
- The start page sends any unsaved answers before loading the figures, so a
  session just finished is included.

## Not included

Trends, charts, streaks, per-level figures and resetting the figures.
