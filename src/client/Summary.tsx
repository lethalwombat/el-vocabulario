import type { Run } from "./run.ts";

type Props = {
  run: Run;
  onAgain: () => void;
  onDone: () => void;
  starting: boolean;
  problem: string;
};

export function Summary({ run, onAgain, onDone, starting, problem }: Props) {
  return (
    <div className="screen">
      <div className="prompt">
        <h1 className="word">
          {run.marks.filter(Boolean).length} of {run.total}
        </h1>
        <p className="hint">right on the first try</p>
      </div>
      {run.missed.length > 0 && (
        <section>
          <h2>Missed this time</h2>
          <ul className="missed">
            {run.missed.map((q) => (
              <li key={q.id}>
                <span lang="es">
                  {q.direction === "es-en" ? q.prompt : q.answer}
                </span>
                <span className="hint">
                  {q.direction === "es-en" ? q.answer : q.prompt}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="spacer" />
      {problem && <p role="alert">{problem}</p>}
      <button
        type="button"
        className="primary"
        disabled={starting}
        onClick={onAgain}
      >
        Practise {run.total} more
      </button>
      <button type="button" onClick={onDone}>
        Done
      </button>
    </div>
  );
}
