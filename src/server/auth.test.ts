import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { passwordFrom } from "./auth.ts";
import { openDatabase } from "./db.ts";

const PASSWORD = "correct horse battery";
const DAY = 24 * 60 * 60 * 1000;

function setup({ password = PASSWORD, secure = false } = {}) {
  const clock = { time: 1_000_000 };
  const app = createApp(openDatabase(":memory:"), {
    password,
    secure,
    now: () => clock.time,
  });
  return { app, clock };
}

type App = ReturnType<typeof setup>["app"];

const login = (app: App, password: string, forwardedFor?: string) =>
  app.request("/api/login", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(forwardedFor && { "x-forwarded-for": forwardedFor }),
    },
    body: JSON.stringify({ password }),
  });

/** The cookie as the browser would send it back. */
async function signIn(app: App) {
  const res = await login(app, PASSWORD);
  return res.headers.get("set-cookie")?.split(";")[0] ?? "";
}

const settings = (app: App, cookie = "") =>
  app.request("/api/settings", { headers: { cookie } });

describe("passwordFrom", () => {
  it("refuses production without a long password", () => {
    const production = { NODE_ENV: "production" };
    expect(() => passwordFrom(production)).toThrow("APP_PASSWORD");
    expect(() =>
      passwordFrom({ ...production, APP_PASSWORD: "elevenchars" }),
    ).toThrow("APP_PASSWORD");
    expect(passwordFrom({ ...production, APP_PASSWORD: "twelve chars" })).toBe(
      "twelve chars",
    );
  });

  it("is optional in development", () => {
    expect(passwordFrom({})).toBeUndefined();
    expect(passwordFrom({ APP_PASSWORD: "" })).toBeUndefined();
  });
});

describe("a signed-out browser", () => {
  it.each([
    ["GET", "/api/summary?today=2026-01-01"],
    ["GET", "/api/session?today=2026-01-01&mode=mixed&count=5&levels=1"],
    ["GET", "/api/words?today=2026-01-01"],
    ["PUT", "/api/words/1/hidden"],
    ["POST", "/api/answers"],
    ["POST", "/api/sessions"],
    ["GET", "/api/settings"],
    ["PUT", "/api/settings"],
  ])("is refused %s %s", async (method, path) => {
    const res = await setup().app.request(path, { method });
    expect(res.status).toBe(401);
  });

  it("can still check health", async () => {
    expect((await setup().app.request("/api/health")).status).toBe(200);
  });
});

describe("signing in", () => {
  it("lets the browser in with a protected cookie", async () => {
    const { app } = setup({ secure: true });
    const res = await login(app, PASSWORD);
    expect(res.status).toBe(204);
    const header = res.headers.get("set-cookie") ?? "";
    for (const part of ["HttpOnly", "Secure", "SameSite=Strict", "Max-Age="]) {
      expect(header).toContain(part);
    }
    expect((await settings(app, header.split(";")[0])).status).toBe(200);
  });

  it("refuses a wrong password without a cookie", async () => {
    const res = await login(setup().app, "not the password");
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("refuses a request that is not JSON", async () => {
    const res = await setup().app.request("/api/login", {
      method: "POST",
      body: JSON.stringify({ password: PASSWORD }),
    });
    expect(res.status).toBe(400);
  });

  it("refuses an altered cookie", async () => {
    const { app } = setup();
    const cookie = await signIn(app);
    const later = cookie.replace("session=", "session=9");
    expect((await settings(app, later)).status).toBe(401);
  });

  it("lasts 90 days", async () => {
    const { app, clock } = setup();
    const cookie = await signIn(app);
    clock.time += 90 * DAY - 1;
    expect((await settings(app, cookie)).status).toBe(200);
    clock.time += 1;
    expect((await settings(app, cookie)).status).toBe(401);
  });

  it("survives a restart but not a new password", async () => {
    const cookie = await signIn(setup().app);
    expect((await settings(setup().app, cookie)).status).toBe(200);
    const changed = setup({ password: "another long password" });
    expect((await settings(changed.app, cookie)).status).toBe(401);
  });

  it("clears the cookie on sign-out", async () => {
    const res = await setup().app.request("/api/logout", { method: "POST" });
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("wrong passwords", () => {
  async function fail(app: App, times: number, forwardedFor?: string) {
    for (let i = 0; i < times; i++) {
      expect((await login(app, "wrong", forwardedFor)).status).toBe(401);
    }
  }

  it("block the address for 15 minutes after the fifth", async () => {
    const { app, clock } = setup();
    await fail(app, 5);
    const blocked = await login(app, PASSWORD);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBe("900");
    clock.time += 15 * 60 * 1000;
    expect((await login(app, PASSWORD)).status).toBe(204);
  });

  it("are forgotten after signing in", async () => {
    const { app } = setup();
    await fail(app, 4);
    await signIn(app);
    await fail(app, 5);
  });

  it("are counted by the address the proxy added", async () => {
    const { app } = setup();
    await fail(app, 5, "203.0.113.1");
    // A forged first entry does not make it another address.
    const forged = await login(app, PASSWORD, "10.0.0.9, 203.0.113.1");
    expect(forged.status).toBe(429);
    expect((await login(app, PASSWORD, "203.0.113.2")).status).toBe(204);
  });
});
