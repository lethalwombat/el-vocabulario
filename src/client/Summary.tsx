import { goHome } from "./nav.ts";
import { Problem } from "./Problem.tsx";
import { Progress } from "./Progress.tsx";
import type { Run } from "./run.ts";
import { Leave, TopBar } from "./TopBar.tsx";

type Props = {
  run: Run;
  onAgain: () => void;
  starting: boolean;
  problem: string;
};

export function Summary({ run, onAgain, starting, problem }: Props) {
  return (
    <div className="screen summary">
      <TopBar>
        <Leave icon="close" label="Close" />
        <Progress run={run} />
      </TopBar>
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
      {problem && <Problem message={problem} />}
      <button
        type="button"
        className="primary"
        disabled={starting}
        onClick={onAgain}
      >
        Practise {run.total} more
      </button>
      <button type="button" className="secondary" onClick={goHome}>
        Done
      </button>
    </div>
  );
}
