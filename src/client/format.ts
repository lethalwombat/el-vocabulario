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
