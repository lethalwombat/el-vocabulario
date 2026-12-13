import { type Result, sendResult } from "./api.ts";

/**
 * Saves results one at a time, in order. A result that fails stays queued and
 * is sent again with the next one, or on `flush`.
 */
export function createSaver(
  onPending: (failed: boolean) => void,
  send: (result: Result) => Promise<void> = sendResult,
) {
  const queue: Result[] = [];
  let running: Promise<void> | null = null;

  async function drain() {
    while (queue[0]) {
      try {
        await send(queue[0]);
      } catch {
        onPending(true);
        return;
      }
      queue.shift();
    }
    onPending(false);
  }

  function flush(): Promise<void> {
    running ??= drain().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    flush,
    save(result: Result) {
      queue.push(result);
      return flush();
    },
  };
}
