import type { CSSProperties } from "react";
import type { Question } from "../server/types.ts";
import { goHome } from "./nav.ts";
import { Problem } from "./Problem.tsx";
import { Progress } from "./Progress.tsx";
import { Reveal } from "./Reveal.tsx";
import { gains, type Run } from "./run.ts";
import { Score } from "./Score.tsx";
import { Leave, TopBar } from "./TopBar.tsx";

function heading(right: number, total: number): string {
  if (right === total) return "All correct";
  return right / total >= 0.7 ? "Well done" : "Keep going";
}

/** The Spanish word and its English, whichever way it was asked. */
function WordList({ questions }: { questions: Question[] }) {
  return (
    <ul className="missed">
      {questions.map((q, i) => (
        <li key={q.id} style={{ "--i": i } as CSSProperties}>
          <span lang="es">{q.direction === "es-en" ? q.prompt : q.answer}</span>
          <span className="hint">
            {q.direction === "es-en" ? q.answer : q.prompt}
          </span>
        </li>
      ))}
    </ul>
  );
}

type Props = {
  run: Run;
  onAgain: () => void;
  starting: boolean;
  problem: string;
};

export function Summary({ run, onAgain, starting, problem }: Props) {
  const right = run.marks.filter(Boolean).length;
  const { learned, closer } = gains(run);
  return (
    <div className="screen summary">
      <TopBar>
        <Leave icon="close" label="Close" />
        <Progress run={run} />
      </TopBar>
      <div className="result">
        <h1 className="word">{heading(right, run.total)}</h1>
        <Score right={right} total={run.total} />
        <p className="hint">right on the first try</p>
      </div>
      {learned.length > 0 && (
        <section>
          <h2>Now learned</h2>
          <WordList questions={learned} />
        </section>
      )}
      {closer.length > 0 && (
        <p className="closer">
          <strong>{closer.length}</strong> closer to learned
        </p>
      )}
      {run.missed.length > 0 && (
        <section>
          <h2>Missed this time</h2>
          <WordList questions={run.missed} />
        </section>
      )}
      <div className="spacer" />
      <Reveal>{problem && <Problem message={problem} />}</Reveal>
      <button
        type="button"
        className="primary"
        disabled={starting}
        aria-busy={starting}
        onClick={onAgain}
      >
        {starting && <span className="spinner" aria-hidden="true" />}
        Practise {run.total} more
      </button>
      <button type="button" className="secondary" onClick={goHome}>
        Done
      </button>
    </div>
  );
}
