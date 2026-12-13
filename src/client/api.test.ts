import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSettings, login, sendResult } from "./api.ts";
import { isSignedOut, signedIn } from "./signin.ts";

const answer = (status: number, body: unknown = null) =>
  new Response(body === null ? null : JSON.stringify(body), { status });

afterEach(() => {
  signedIn();
  vi.unstubAllGlobals();
});

describe("a request that needs signing in", () => {
  it("waits for it, then is sent again", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(answer(401))
      .mockResolvedValueOnce(answer(204));
    vi.stubGlobal("fetch", fetch);

    const sent = sendResult({ today: "2026-01-01", at: 1 });
    await vi.waitFor(() => expect(isSignedOut()).toBe(true));
    expect(fetch).toHaveBeenCalledTimes(1);

    signedIn();
    await sent;
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]).toEqual(fetch.mock.calls[0]);
  });

  it("shares one sign-in with the others", async () => {
    let signedInYet = false;
    vi.stubGlobal("fetch", async () =>
      signedInYet ? answer(200, {}) : answer(401),
    );

    const both = Promise.all([fetchSettings(), fetchSettings()]);
    await vi.waitFor(() => expect(isSignedOut()).toBe(true));
    signedInYet = true;
    signedIn();

    await expect(both).resolves.toEqual([{}, {}]);
  });
});

describe("login", () => {
  it.each([
    [204, "ok"],
    [401, "wrong"],
    [429, "blocked"],
  ])("reads %i as %s", async (status, outcome) => {
    vi.stubGlobal("fetch", async () => answer(status));
    await expect(login("password")).resolves.toBe(outcome);
    expect(isSignedOut()).toBe(false);
  });

  it("fails on anything else", async () => {
    vi.stubGlobal("fetch", async () => answer(500));
    await expect(login("password")).rejects.toThrow("500");
  });
});
