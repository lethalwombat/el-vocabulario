# Spec: day streak and time since practice

**Status:** proposed

## Goal

The start page shows how many days in a row the learner has practised, and how
long it is since they last did.

## Metrics

| Label               | Definition                                        |
| ------------------- | ------------------------------------------------- |
| Day streak          | Days in a row with at least one finished session  |
| Since last practice | Time since the last answer                        |

### Day streak

- A session is finished when its summary appears, so missed words that are
  asked again have been answered too. A session left early does not count.
- A day is the learner's local date on which the session finished.
- With a finished session today, the count includes today.
- Without one, the count up to yesterday stays, marked "Not done today". It
  drops to 0 after a whole day is missed.
- Finished sessions were not recorded before, so the streak starts at 0.

### Since last practice

- Counts from the last answer, whether or not that session was finished.
  Retries of a miss are not sent to the server, so only finishing the session
  records them: after leaving during the retries, it counts from the last first
  answer.
- Reads `HH:MM:SS`, and `2d 03:12:07` from a day on. It ticks every second.
- Times were not recorded before, so it shows a dash until the next answer.

## Data

Both changes keep existing data and are safe to repeat on every start.

- `attempts` gets a nullable `answered_at` column (milliseconds since 1970),
  added only if it is missing.
- A new `sessions` table: `finished_at` (milliseconds, the key) and
  `finished_on` (`YYYY-MM-DD`).

Both times come from the client, so a result sent again after a dropped
connection keeps the time it happened.

## API and screen

- `POST /api/answers` also takes `at`.
- A new `POST /api/sessions` takes `at` and `today`. Sending the same one twice
  stores it once. It goes through the same retry queue as answers.
- `GET /api/summary` also returns `dayStreak`, `practisedToday` and
  `lastPracticeAt`.
- A second row of two figures under the existing three. Start stays on screen on
  short phones.

## Checks

- Server tests: the streak across a gap, a month end, several sessions in a day
  and today not yet done; a session sent twice; the column added to an existing
  database without losing rows.
- Client tests: the timer format and the queue with a failed send.
- Screenshots at 390 px and on a short screen.

## Not included

Longest streak, a streak calendar, daily goals and reminders.
