import type { CSSProperties } from "react";
import { useCountUp } from "./useCountUp.ts";

const DOTS = Array.from({ length: 12 }, (_, i) => i);

/** A ring that fills to the first-try score while the number counts up. */
export function Score({ right, total }: { right: number; total: number }) {
  const shown = useCountUp(right, 0);
  const share = total ? right / total : 0;
  return (
    <div
      className="score"
      role="img"
      aria-label={`${right} of ${total} right on the first try`}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="track" cx="60" cy="60" r="54" />
        {right > 0 && (
          <circle
            className="fill"
            cx="60"
            cy="60"
            r="54"
            pathLength="1"
            strokeDashoffset={1 - share}
          />
        )}
      </svg>
      <span className="word">{shown}</span>
      <span className="hint">of {total}</span>
      {right === total &&
        DOTS.map((i) => (
          <span key={i} className="dot" style={{ "--i": i } as CSSProperties} />
        ))}
    </div>
  );
}
