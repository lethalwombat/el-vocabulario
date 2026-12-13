import { type ReactNode, useEffect, useRef, useState } from "react";
import { settled } from "./motion.ts";

/** Unfolds its content when it arrives, and folds it away before removing it. */
export function Reveal({ children }: { children: ReactNode }) {
  const show = Boolean(children);
  // What was last shown, to fold away once there is nothing to show.
  const last = useRef(children);
  if (show) last.current = children;
  const [mounted, setMounted] = useState(show);
  if (show && !mounted) setMounted(true);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (show || !box.current) return;
    let current = true;
    void settled(box.current).then(() => {
      if (current) setMounted(false);
    });
    return () => {
      current = false;
    };
  }, [show]);

  if (!mounted && !show) return null;
  return (
    <div ref={box} className={show ? "fold appear" : "fold shut"} inert={!show}>
      <div>{show ? children : last.current}</div>
    </div>
  );
}
