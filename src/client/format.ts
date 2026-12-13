/** Rounded down, so that 100% means no misses. */
export function percent(correct = 0, attempts = 0): string {
  return attempts ? `${Math.floor((correct * 100) / attempts)}%` : "–";
}

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** A YYYY-MM-DD day, or a dash where there is none. */
export function formatDay(day: string | null): string {
  return day ? DATE.format(new Date(`${day}T00:00:00Z`)) : "–";
}

/** `HH:MM:SS`, with the days in front from a day on. */
export function formatElapsed(ms: number): string {
  // A clock set back reads as no time at all.
  const seconds = Math.max(Math.floor(ms / 1000), 0);
  const days = Math.floor(seconds / 86_400);
  const clock = [seconds / 3600, seconds / 60, seconds]
    .map((n, i) => Math.floor(n % (i ? 60 : 24)))
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return days ? `${days}d ${clock}` : clock;
}
