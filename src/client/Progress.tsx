import type { Run } from "./run.ts";

function segment(run: Run, id: number, i: number): string {
  if (run.marks[i] === true) return "ok";
  if (run.marks[i] === false) {
    return run.recovered.includes(id) ? "miss recovered" : "miss";
  }
  return i === run.index ? "now" : "";
}

/** One segment per question of the session. */
export function Progress({ run }: { run: Run }) {
  return (
    <div className={run.total > 25 ? "bar dense" : "bar"} aria-hidden="true">
      {run.queue.slice(0, run.total).map((q, i) => (
        <div key={q.id} className={`seg ${segment(run, q.id, i)}`} />
      ))}
    </div>
  );
}
