import { useEffect, useRef, useState } from "react";

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Counts from the number last shown to `value`, starting at `from`. With
 * reduced motion the value is shown at once.
 */
export function useCountUp(value: number, from = value, ms = 900): number {
  const [shown, setShown] = useState(() => (reducedMotion() ? value : from));
  const last = useRef(shown);

  useEffect(() => {
    const start = last.current;
    const show = (next: number) => {
      last.current = next;
      setShown(next);
    };
    if (start === value || reducedMotion()) return show(value);

    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(Math.max((now - began) / ms, 0), 1);
      // Eases out.
      show(start + (value - start) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);

  return Math.round(shown);
}
