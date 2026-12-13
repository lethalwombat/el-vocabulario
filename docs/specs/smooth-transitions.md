# Spec: smooth transitions

**Status:** agreed

## Goal

Nothing on any screen appears, disappears or moves in one frame, and every
screen does it the same way.

This replaces the words and settings transitions in
[motion and rewards](motion-and-rewards.md).

## Timing

| Name      | Length | Used for                                                  |
| --------- | ------ | --------------------------------------------------------- |
| `--press` | 100 ms | A control shrinking while pressed                         |
| `--move`  | 240 ms | Screen changes, open, close, add, remove, fades, colours  |

Both use one easing curve. Reward effects (lift, shake, drawn mark, combo pulse,
score ring, burst) keep their own lengths, as agreed in
[motion and rewards](motion-and-rewards.md).

## Rules

- A row or box that opens or arrives unfolds and fades in; one that closes or
  is removed folds away and fades out. What follows moves with it.
- This is an exception to "only position, scale and opacity move": height may
  animate for folding.
- Content that replaces older content starts half faded, so there is no blank
  frame.
- A line that comes and goes in a fixed place keeps its space.
- An animation never delays a tap.
- With "reduce motion" on: short fades only, no folding.

## By screen

- **Words:** a row opens and closes by folding, and can be reversed midway. A
  hidden or unhidden word folds away. While a new filter or search loads, the
  previous list stays, dimmed; if loading fails it is removed. Rows from "Show
  more" fade in.
- **Settings:** an added step unfolds and a removed one folds away. The form
  fades in over its placeholders. "Saved" has its space reserved.
- **Start page:** the heading fades in over its placeholder.
- **All screens:** error boxes unfold and fold away.

## Checks

- Screenshots and measurements at 390 px, with and without reduced motion.
- By the owner, on the phone: the pace feels right.

## Not included

Animating the screen being left, and swipe gestures.
