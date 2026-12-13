import { useState } from "react";
import { fetchSession, today } from "./api.ts";
import { Home } from "./Home.tsx";
import { loadPrefs, type Prefs, savePrefs } from "./prefs.ts";
import { Quiz } from "./Quiz.tsx";
import { advance, answer, isFirstTry, type Run, startRun } from "./run.ts";
import { Summary } from "./Summary.tsx";
import { createSaver } from "./saver.ts";

export function App() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [run, setRun] = useState<Run | null>(null);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [saver] = useState(() => createSaver(setUnsaved));

  function change(next: Prefs) {
    setPrefs(next);
    savePrefs(next);
  }

  async function start() {
    setStarting(true);
    setProblem("");
    try {
      // Unsaved answers would bring the same words straight back.
      await saver.flush();
      const questions = await fetchSession(prefs);
      if (questions.length) setRun(startRun(questions));
      else {
        setRun(null);
        setProblem("Nothing to practise. Choose more levels.");
      }
    } catch {
      setProblem("Couldn’t start. Check your connection and try again.");
    }
    setStarting(false);
  }

  function record(correct: boolean) {
    if (!run) return;
    const question = run.queue[run.index];
    if (question && isFirstTry(run)) {
      void saver.save({ wordId: question.id, correct, today: today() });
    }
    setRun(answer(run, correct));
  }

  const home = () => setRun(null);

  return (
    <main className="app">
      {unsaved && (
        <div className="banner" role="alert">
          <span>Your last answers aren’t saved yet.</span>
          <button type="button" onClick={() => void saver.flush()}>
            Save again
          </button>
        </div>
      )}
      {!run ? (
        <Home
          prefs={prefs}
          flush={saver.flush}
          onChange={change}
          onStart={start}
          starting={starting}
          problem={problem}
        />
      ) : run.index < run.queue.length ? (
        <Quiz
          key={run.index}
          run={run}
          onAnswer={record}
          onNext={() => setRun(advance(run))}
          onQuit={home}
        />
      ) : (
        <Summary
          run={run}
          onAgain={start}
          onDone={home}
          starting={starting}
          problem={problem}
        />
      )}
    </main>
  );
}
