import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Question } from "../server/types.ts";
import { type Grade, grade } from "./grade.ts";
import { isFirstTry, type Run } from "./run.ts";

const KEYS = ["á", "é", "í", "ó", "ú", "ñ", "ü"];

type Props = {
  run: Run;
  onAnswer: (correct: boolean) => void;
  onNext: () => void;
  onQuit: () => void;
};

/** One question. The parent remounts it for each, which resets its state. */
export function Quiz({ run, onAnswer, onNext, onQuit }: Props) {
  // Captured once: a miss appends to the queue while this one is on screen.
  const [question] = useState(() => run.queue[run.index] as Question);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState("");
  const [result, setResult] = useState<Grade | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const done = result !== null && result !== "near";

  useEffect(() => {
    if (done) forward.current?.focus();
    else input.current?.focus();
  }, [done]);

  function settle(next: Grade) {
    setResult(next);
    onAnswer(next !== "wrong");
  }

  function pick(option: string) {
    if (done) return;
    setPicked(option);
    settle(option === question.answer ? "ok" : "wrong");
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (done || !typed.trim()) return;
    const next = grade(
      typed,
      question.expected,
      question.synonyms,
      run.settings,
    );
    // One retry for a typo.
    if (next === "near" && result === "near") settle("wrong");
    else if (next === "near") setResult("near");
    else settle(next);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const option = question.options[Number(event.key) - 1];
      if (option !== undefined) pick(option);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function addKey(key: string) {
    const field = input.current;
    const from = field?.selectionStart ?? typed.length;
    const to = field?.selectionEnd ?? from;
    setTyped(typed.slice(0, from) + key + typed.slice(to));
    requestAnimationFrame(() => field?.setSelectionRange(from + 1, from + 1));
  }

  const counter = isFirstTry(run)
    ? `${run.index + 1} of ${run.total}`
    : "Retry";
  const isTyped = question.kind === "typed";

  const feedback = (
    <div className="feedback" aria-live="polite">
      {result && <Note question={question} result={result} />}
      {done && (
        <div className="example">
          <p lang="es">{question.exampleEs}</p>
          <p className="hint">{question.exampleEn}</p>
        </div>
      )}
    </div>
  );
  const next = (
    <button
      ref={forward}
      type="button"
      className={done ? "primary" : "primary unseen"}
      onClick={onNext}
    >
      Continue
    </button>
  );

  return (
    <div className={isTyped ? "screen typing" : "screen"}>
      <div className="top">
        <button
          type="button"
          className="close"
          aria-label="End session"
          onClick={onQuit}
        >
          ×
        </button>
        <div
          className={run.total > 25 ? "bar dense" : "bar"}
          aria-hidden="true"
        >
          {run.queue.slice(0, run.total).map((q, i) => (
            <div
              key={q.id}
              className={`seg ${run.marks[i] === true ? "ok" : run.marks[i] === false ? "miss" : i === run.index ? "now" : ""}`}
            />
          ))}
        </div>
        <p className="hint">{counter}</p>
      </div>

      <div className="prompt">
        <h1
          className="word"
          lang={question.direction === "es-en" ? "es" : "en"}
        >
          {question.prompt}
        </h1>
        {question.direction === "en-es" && (
          <p className="hint">
            {isTyped
              ? `Type it in Spanish${question.expected.article === "el" || question.expected.article === "la" ? ", with el or la" : ""}`
              : "Which is it in Spanish?"}
          </p>
        )}
        {isTyped && <p className="context">“{question.exampleEn}”</p>}
      </div>

      {isTyped ? (
        <>
          <form onSubmit={check}>
            <input
              ref={input}
              className="field"
              lang="es"
              aria-label="Your answer in Spanish"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              readOnly={done}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            {!done && (
              <>
                <div className="keys">
                  {KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      // Keeps the on-screen keyboard open.
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => addKey(key)}
                    >
                      {key}
                    </button>
                  ))}
                </div>
                <button type="submit" className="primary">
                  Check
                </button>
              </>
            )}
          </form>
          {feedback}
          {done && next}
        </>
      ) : (
        // Feedback goes above the options, and Continue keeps its place while
        // hidden, so that answering does not move the options.
        <>
          {feedback}
          <div className="options">
            {question.options.map((option) => (
              <button
                key={option}
                type="button"
                className={`option${done && option === question.answer ? " right" : done && option === picked ? " wrong" : ""}`}
                onClick={() => pick(option)}
              >
                {option}
              </button>
            ))}
          </div>
          {next}
        </>
      )}
    </div>
  );
}

function Note({ question, result }: { question: Question; result: Grade }) {
  const notes: Record<Grade, [string, string]> = {
    ok: ["ok", "Correct"],
    fix: ["ok", "Correct. Watch the spelling:"],
    synonym: ["ok", "Also correct. We were looking for"],
    near: ["near", "Almost. One letter is off, try again."],
    wrong: ["no", "Not quite. The answer is"],
  };
  const [tone, title] = notes[result];
  return (
    <div className={`note ${tone}`}>
      <strong>{title}</strong>
      {result !== "near" && <span>{question.answer}</span>}
    </div>
  );
}
