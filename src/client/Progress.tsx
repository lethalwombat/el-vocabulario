import type { Run } from "./run.ts";

/** One segment per question of the session. */
export function Progress({ run }: { run: Run }) {
  return (
    <div className={run.total > 25 ? "bar dense" : "bar"} aria-hidden="true">
      {run.queue.slice(0, run.total).map((q, i) => (
        <div
          key={q.id}
          className={`seg ${run.marks[i] === true ? "ok" : run.marks[i] === false ? "miss" : i === run.index ? "now" : ""}`}
        />
      ))}
    </div>
  );
}
