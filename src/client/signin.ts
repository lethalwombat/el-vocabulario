/** Whether the server has asked for the password, and who is waiting for it. */
let waiting: { promise: Promise<void>; done: () => void } | null = null;
const listeners = new Set<() => void>();

const notify = () => {
  for (const listener of listeners) listener();
};

export const isSignedOut = () => waiting !== null;

export function subscribeSignIn(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks for the password. Resolves once it has been given. */
export function requireSignIn(): Promise<void> {
  if (!waiting) {
    let done = () => {};
    const promise = new Promise<void>((resolve) => {
      done = resolve;
    });
    waiting = { promise, done };
    notify();
  }
  return waiting.promise;
}

export function signedIn() {
  const was = waiting;
  waiting = null;
  was?.done();
  notify();
}
