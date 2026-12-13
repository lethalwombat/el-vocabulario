import { useState, useSyncExternalStore } from "react";
import { fetchSession, fetchSettings, today } from "./api.ts";
import { Home } from "./Home.tsx";
import { enterFrom } from "./motion.ts";
import { loadPrefs, type Prefs, savePrefs } from "./prefs.ts";
import { Quiz } from "./Quiz.tsx";
import { advance, answer, isFirstTry, type Run, startRun } from "./run.ts";
import { Settings } from "./Settings.tsx";
import { Summary } from "./Summary.tsx";
import { createSaver } from "./saver.ts";
import { Words } from "./Words.tsx";

/** The hash is the only routing: reload and the back button just work. */
function subscribe(onChange: () => void) {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
}

export function App() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [run, setRun] = useState<Run | null>(null);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [saver] = useState(() => createSaver(setUnsaved));
  const hash = useSyncExternalStore(subscribe, () => location.hash);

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
      const [questions, settings] = await Promise.all([
        fetchSession(prefs),
        fetchSettings(),
      ]);
      if (questions.length) setRun(startRun(questions, settings));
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

  const screen =
    hash === "#/words" || hash === "#/settings"
      ? hash.slice(2)
      : !run
        ? "home"
        : run.index < run.queue.length
          ? `quiz:${run.index}`
          : "summary";
  // Kept until the screen changes, so that a re-render doesn't replay it.
  const [shown, setShown] = useState({ screen, enter: "none" });
  if (shown.screen !== screen) {
    setShown({ screen, enter: enterFrom(shown.screen, screen) });
  }

  return (
    <main className="app" data-enter={shown.enter}>
      {unsaved && (
        <div className="banner" role="alert">
          <span>Your last answers aren’t saved yet.</span>
          <button type="button" onClick={() => void saver.flush()}>
            Save again
          </button>
        </div>
      )}
      {hash === "#/words" ? (
        <Words flush={saver.flush} />
      ) : hash === "#/settings" ? (
        <Settings flush={saver.flush} />
      ) : !run ? (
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
