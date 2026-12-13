import { COMBO_SHOWN, combo, isMilestone } from "./run.ts";

type Props = {
  marks: boolean[];
  /** The latest mark was made by the question on screen. */
  fresh: boolean;
};

/** "3 in a row", under the progress bar. It takes no layout space. */
export function Combo({ marks, fresh }: Props) {
  const count = combo(marks);
  if (count >= COMBO_SHOWN) {
    const change = !fresh
      ? ""
      : count === COMBO_SHOWN
        ? " new"
        : isMilestone(count)
          ? " pulse"
          : "";
    return <p className={`combo${change}`}>{count} in a row</p>;
  }
  // A miss fades it out.
  const lost = combo(marks.slice(0, -1));
  if (!fresh || marks.at(-1) !== false || lost < COMBO_SHOWN) return null;
  return (
    <p className="combo gone" aria-hidden="true">
      {lost} in a row
    </p>
  );
}
