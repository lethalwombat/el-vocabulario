import { useEffect, useState } from "react";
import { formatElapsed } from "./format.ts";

/** The time since `since`, ticking. */
export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    // More often than each second, so that none is seen to be skipped.
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  return formatElapsed(now - since);
}
