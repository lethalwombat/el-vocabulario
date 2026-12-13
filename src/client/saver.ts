import { type Result, sendResult } from "./api.ts";

/**
 * Saves results one at a time, in order. A result that fails stays queued and
 * is sent again with the next one, or on `flush`. Both resolve to whether
 * everything queued has been saved; they do not reject.
 */
export function createSaver(
  onPending: (failed: boolean) => void,
  send: (result: Result) => Promise<void> = sendResult,
) {
  const queue: Result[] = [];
  let running: Promise<boolean> | null = null;

  async function drain() {
    while (queue[0]) {
      try {
        await send(queue[0]);
      } catch {
        onPending(true);
        return false;
      }
      queue.shift();
    }
    onPending(false);
    return true;
  }

  function flush(): Promise<boolean> {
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
