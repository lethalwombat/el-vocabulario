# Spec: learning settings

**Status:** agreed

## Goal

The learner can change the rules that were fixed in the code: when a word counts
as learned, how reviews are spaced, and how strict answers are.

## Settings

The defaults are today's behaviour, so nothing changes until one is edited.

| Setting                                        | Default         | Allowed                    |
| ---------------------------------------------- | --------------- | -------------------------- |
| Correct in a row to count as learned           | 2               | 1 to 20                    |
| Correct in a row to be typed in Mixed mode     | 2               | 1 to 20                    |
| Correct in a row to be asked English → Spanish | 2               | 1 to 20                    |
| Days between reviews                           | 1, 3, 7, 14, 30 | 1 to 10 steps of 1 to 365  |
| Accept a missing accent                        | On              | On or off                  |
| Accept a missing article                       | On              | On or off                  |
| Accept another word with the same meaning      | On              | On or off                  |
| Retry after a one-letter typo                  | On              | On or off                  |
| Repeat missed words in the session             | On              | On or off                  |

## Behaviour

- The three thresholds are independent. A typed question is always English →
  Spanish, so the direction threshold only shows in multiple choice.
- The learned threshold applies to all progress at once: the start page figure
  and the words page follow the new number.
- Review gaps apply from each word's next answer. Dates already scheduled stay.
- The first gap also applies after a miss. The last gap repeats.
- With a grading switch off, that answer is wrong, and the correct one is shown.
- With repeats off, a missed word is not asked again in the session. The score
  and the missed list are unchanged.
- A session keeps the settings it started with.

## Page

- A "Settings" link on the start page opens `#/settings`, with a link back.
- Three groups: learning, reviews and answering. Gaps are a list of numbers
  with "Add step" and "Remove".
- "Save" applies all changes together. An invalid value is explained and nothing
  is saved. Leaving without saving discards the changes.
- "Reset to defaults" fills in the defaults; "Save" then applies them.

## Data and API

- Settings are stored in the database, so phone and computer share them.
- A new `settings` table, added with `CREATE TABLE IF NOT EXISTS`. Without a
  saved value, a setting has its default.
- `GET /api/settings` returns every setting. `PUT /api/settings` takes all of
  them, checks them and stores them.
- The client grades typed answers, so it loads the settings when a session
  starts.

## Not included

Options per question (4), session length quick picks, words per level, the
100-question limit, list page size and the choice of wrong options stay fixed.
Settings per level or per word, and rescheduling existing reviews.

This replaces the fixed rules in the [practice UI](practice-ui.md), [start page
metrics](start-page-metrics.md) and [words page](words-page.md) specs.
