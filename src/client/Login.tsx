import { type FormEvent, useState } from "react";
import { login } from "./api.ts";
import { Problem } from "./Problem.tsx";
import { Reveal } from "./Reveal.tsx";
import { signedIn } from "./signin.ts";
import { TopBar } from "./TopBar.tsx";

const PROBLEMS = {
  wrong: "Wrong password.",
  blocked: "Too many attempts. Try again in 15 minutes.",
};

export function Login() {
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!password) return;
    setSending(true);
    setProblem("");
    try {
      const outcome = await login(password);
      if (outcome === "ok") return signedIn();
      setProblem(PROBLEMS[outcome]);
    } catch {
      setProblem("Couldn’t sign in. Check your connection and try again.");
    }
    setSending(false);
  }

  return (
    <div className="screen">
      <TopBar>
        <p className="brand">El Vocabulario</p>
      </TopBar>
      <div className="spacer" />
      <form onSubmit={submit}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          className="control"
          type="password"
          autoComplete="current-password"
          // The only thing to do on this screen.
          // biome-ignore lint/a11y/noAutofocus: see above
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Reveal>{problem && <Problem message={problem} />}</Reveal>
        <button
          type="submit"
          className="primary"
          disabled={sending || !password}
          aria-busy={sending}
        >
          {sending && <span className="spinner" aria-hidden="true" />}
          Sign in
        </button>
      </form>
      <div className="spacer" />
    </div>
  );
}
