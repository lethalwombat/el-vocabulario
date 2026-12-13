import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { fetchSession, fetchSettings, today } from "./api.ts";
import { Home } from "./Home.tsx";
import { Login } from "./Login.tsx";
import { enterFrom } from "./motion.ts";
import { isHome, openPractice, PRACTICE, screenFor, subscribe } from "./nav.ts";
import { Problem } from "./Problem.tsx";
import { loadPrefs, type Prefs, savePrefs } from "./prefs.ts";
import { Quiz } from "./Quiz.tsx";
import { Reveal } from "./Reveal.tsx";
import { advance, answer, isFirstTry, type Run, startRun } from "./run.ts";
import { Settings } from "./Settings.tsx";
import { Summary } from "./Summary.tsx";
import { createSaver } from "./saver.ts";
import { isSignedOut, subscribeSignIn } from "./signin.ts";
import { Words } from "./Words.tsx";

export function App() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [run, setRun] = useState<Run | null>(null);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [saver] = useState(() => createSaver(setUnsaved));
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const signedOut = useSyncExternalStore(subscribeSignIn, isSignedOut);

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
      if (questions.length) {
        // Not if another page was opened while this loaded.
        if (isHome(location.hash) || location.hash === PRACTICE) {
          openPractice();
          setRun(startRun(questions, settings));
        }
      } else {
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
      void saver.save({
        wordId: question.id,
        correct,
        today: today(),
        at: Date.now(),
      });
    }
    setRun(answer(run, correct));
  }

  function next() {
    if (!run) return;
    const following = advance(run);
    // Past the last question is the summary: the session is finished.
    if (!following.queue[following.index]) {
      void saver.save({ today: today(), at: Date.now() });
    }
    setRun(following);
  }

  // Leaving the session's address ends it, however it was left.
  useEffect(() => {
    if (hash === PRACTICE) return;
    setRun(null);
    setProblem("");
  }, [hash]);

  const screen = screenFor(hash, run);
  // A session does not survive a reload, so neither does its address.
  useEffect(() => {
    if (screen === "home" && location.hash === PRACTICE) {
      history.replaceState(null, "", "#/");
    }
  }, [screen]);
  useLayoutEffect(() => {
    if (screen) window.scrollTo(0, 0);
  }, [screen]);
  // Kept until the screen changes, so that a re-render doesn't replay it.
  const [shown, setShown] = useState({ screen, enter: "none" });
  if (shown.screen !== screen) {
    setShown({ screen, enter: enterFrom(shown.screen, screen) });
  }

  return (
    <main className="app" data-enter={shown.enter}>
      {signedOut && <Login />}
      {/* Only hidden while signed out, so that nothing on it is lost. */}
      <div className="kept" hidden={signedOut}>
        <Reveal>
          {unsaved && (
            <Problem
              message="Your last answers aren’t saved yet."
              retry="Save again"
              onRetry={() => void saver.flush()}
            />
          )}
        </Reveal>
        {screen === "words" ? (
          <Words flush={saver.flush} />
        ) : screen === "settings" ? (
          <Settings flush={saver.flush} />
        ) : screen === "home" || !run ? (
          <Home
            prefs={prefs}
            flush={saver.flush}
            onChange={change}
            onStart={start}
            starting={starting}
            problem={problem}
          />
        ) : screen === "summary" ? (
          <Summary
            run={run}
            onAgain={start}
            starting={starting}
            problem={problem}
          />
        ) : (
          <Quiz key={run.index} run={run} onAnswer={record} onNext={next} />
        )}
      </div>
    </main>
  );
}
