# Spec: coherent screens

**Status:** agreed

## Goal

Every screen looks and behaves like part of one app, and moving between them
has no flashes or jumps.

## Top bar

One 48 px row at the top of every screen.

| Screen          | Left        | Middle           | Right               |
| --------------- | ----------- | ---------------- | ------------------- |
| Home            | App name    |                  | All words, Settings |
| Words, Settings | ‹ Back      | Page title       |                     |
| Quiz            | × End       | Progress         | Counter             |
| Summary         | × Close     | Finished progress |                     |

- Back and × share one size and position.
- Page titles move into the bar, in the serif at 22 px. The large serif is kept
  for the question, the start page heading and the score.
- Links are not underlined.

## Shared controls

- Two buttons: primary (filled) and secondary (outlined, indigo text).
- On and off settings are switches instead of browser checkboxes.
- A failed load or save is shown in one red-tinted box with a cross, with "Try
  again" inside it where retrying makes sense.
- One separator colour and one corner radius for buttons and boxes.
- Word rows show a marker that turns when the row is open.
- Counts are written the same way everywhere ("1,000 words").

## Loading

- The word "Loading" is not shown. The first load shows placeholders of the
  same size as the content.
- The start page and the words list keep their last contents and show them at
  once on return, then update. Words also keeps its filters and search until
  the app is reloaded.
- The start page heading has a fixed height, so a longer one moves nothing.
- "New words from your levels fill any space left." appears only when words are
  due. With none due it says "Nothing is due today."

## Back

- A session has its own address, `#/practice`. The phone's back gesture does the
  same as ×: it returns to the start page, and answers already given stay saved.
- Back and × remove the history entry instead of adding one, so a second back
  never reopens the screen just left.
- Reloading during a session shows the start page.
- Every screen change starts at the top.

## Settings

- "Save" is pinned to the bottom of the screen and is enabled only when
  something differs from what is stored.
- "Saved" with a checkmark, or the problem, appears in the same bar.
- Leaving still discards unsaved changes.

## Motion and rewards

Builds the rest of [motion and rewards](motion-and-rewards.md), as agreed there:
the streak badge, retry progress, the summary ring, burst and learned lists,
and the start page, words and settings transitions.

## Delivery

One pull request each, in this order:

1. Top bar, shared controls, back behaviour and loading.
2. Streak badge, retry progress and summary.
3. Start page figures, words and settings motion, and the save bar.

## Checks

- Unit tests for the screen and history rules, the badge count, retries left,
  newly learned words and unsaved settings.
- Screenshots of every screen at 390 px and on a short screen, with and without
  reduced motion. Start stays on screen without scrolling.
- By the owner, on the phone: the back gesture, and that the keyboard stays
  open between typed questions.

## Not included

A tab bar, dark theme, and anything listed as not included in the motion spec.
