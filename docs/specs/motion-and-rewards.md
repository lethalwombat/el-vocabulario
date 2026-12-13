# Spec: motion and rewards

**Status:** agreed

## Goal

Answering feels responsive and rewarding, and moving through the app has no
jumps or flashes. Calm and crafted: it must stay pleasant after hundreds of
answers.

## Rules for all motion

- Press feedback in 100 ms, answer feedback and screen changes in 200 to 350 ms,
  the end-of-session flourish under 1.2 s.
- Only position, scale and opacity move (and the stroke of drawn icons), so it
  stays smooth on a phone.
- An animation never delays a tap or takes focus away.
- Answering never moves the options or the Continue button.
- With "reduce motion" on: short fades only, no movement, numbers shown at once.
- CSS and built-in browser animation. No new dependency, no sound, no vibration.

## Everywhere

- Buttons, chips and links shrink slightly while pressed. The grey tap highlight
  is removed.
- A new screen enters in the direction of travel: forward from the right, back
  from the left. A session and its summary rise from below.

## Quiz

- The next question slides in. The progress segment fills, and the counter
  changes with it.
- Right answer: the option lifts, a checkmark draws itself, the other options
  dim, then the note and example follow.
- Miss: the chosen option shakes once, then the right one is marked. A typo
  retry shakes the field. Icons mark right and wrong, besides colour and words.
- From 3 first-try answers in a row, a small "3 in a row" badge appears under
  the progress bar, and pulses at 5, 10 and every 10 after. A miss fades it out.
  It takes no layout space.
- Retries show how many are left ("Retry, 2 left"). A recovered word changes its
  segment from amber to a lighter indigo, so progress stays visible.
- A Continue tap within 300 ms of answering is ignored, so a double tap cannot
  skip the feedback.

## Typing screen

- The keyboard stays open from answer to Continue to the next typed question.
- Check turns into Continue in the same place.
- The note takes the place of the accent keys, in space of a fixed height. The
  example sentence appears below the button. The typo message replaces the hint
  above instead, so the keys stay for the retry.

## Summary

- A ring fills to the first-try score while the number counts up.
- The heading follows the score: all right, 70% or more, or less.
- All right: one small burst of dots from the ring. Nothing on other scores.
- "Now learned" lists the words that reached the learned threshold in this
  session. "Closer to learned" counts other words answered right first time that
  are not learned yet. Each is hidden when empty.
- Missed words appear one after another.

## Start page, words and settings

- The last figures are shown at once on return, and changed ones count up to the
  new value. The first load shows placeholders of the same size instead of
  "Loading".
- Start shows progress inside the button while the session loads.
- Chips change state smoothly.
- Words: an opened word fades in and its marker turns. A new filter fades the
  list in.
- Settings: "Saved" appears with a checkmark. An added review step fades in.

## Data

`Question` also carries `streak`, the word's correct answers in a row before the
session. No schema change.

## Delivery

One pull request each:

1. Motion basics, quiz feedback and the typing screen.
2. Combo badge, retry progress and summary.
3. Start page, words and settings.

## Checks

- Unit tests for the badge count, retries left and newly learned words, and a
  server test for `streak`.
- Screenshots at 390 px and on a short screen, with and without reduced motion.
- By the owner, on the phone: the keyboard stays open, and the pace feels right.

## Not included

Streaks across days, daily goals, sound, vibration, auto-advance, dark theme.
