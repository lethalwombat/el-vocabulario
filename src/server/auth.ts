import { createHash, scryptSync, timingSafeEqual } from "node:crypto";
import { getConnInfo } from "@hono/node-server/conninfo";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";

export const MIN_PASSWORD = 12;
const MAX_FAILURES = 5;
const BLOCK_MS = 15 * 60 * 1000;
const SIGNED_IN_SECONDS = 90 * 24 * 60 * 60;
const COOKIE = "session";

/** The password to ask for. Production refuses to run without a long one. */
export function passwordFrom(env: NodeJS.ProcessEnv): string | undefined {
  const password = env.APP_PASSWORD || undefined;
  if (env.NODE_ENV === "production" && (password?.length ?? 0) < MIN_PASSWORD) {
    throw new Error(
      `APP_PASSWORD must be set to at least ${MIN_PASSWORD} characters`,
    );
  }
  return password;
}

export type AuthOptions = {
  password: string;
  /** Send the cookie over HTTPS only. */
  secure: boolean;
  now?: () => number;
};

const digest = (text: string) => createHash("sha256").update(text).digest();

/** The last address is the one our own proxy added; the rest can be forged. */
function addressOf(c: Context): string {
  const forwarded = c.req.header("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (forwarded) return forwarded;
  try {
    return getConnInfo(c).remote.address ?? "unknown";
  } catch {
    // No socket: the app was called directly, as tests do.
    return "unknown";
  }
}

/** The sign-in routes, and the check that guards everything registered after. */
export function createAuth({ password, secure, now = Date.now }: AuthOptions) {
  // Slow to derive, so that a copied cookie is costly to guess the password from.
  const key = scryptSync(password, "el-vocabulario session", 32);
  const expected = digest(password);
  const failures = new Map<string, { count: number; until: number }>();

  const routes = new Hono();

  routes.post("/api/login", bodyLimit({ maxSize: 4096 }), async (c) => {
    // A JSON content type cannot be sent cross-site without a CORS preflight.
    if (!c.req.header("content-type")?.startsWith("application/json")) {
      return c.json({ error: "expected JSON" }, 400);
    }
    const body = await c.req.json().catch(() => null);
    const given = (body as { password?: unknown } | null)?.password;
    if (typeof given !== "string") {
      return c.json({ error: "expected password" }, 400);
    }
    // Nothing awaits from here to the count, so parallel guesses all count.
    const time = now();
    for (const [address, entry] of failures) {
      if (entry.until <= time) failures.delete(address);
    }
    const address = addressOf(c);
    const entry = failures.get(address);
    if (entry && entry.count >= MAX_FAILURES) {
      c.header("retry-after", String(Math.ceil((entry.until - time) / 1000)));
      return c.json({ error: "too many attempts" }, 429);
    }
    if (!timingSafeEqual(digest(given), expected)) {
      failures.set(address, {
        count: (entry?.count ?? 0) + 1,
        until: entry?.until ?? time + BLOCK_MS,
      });
      return c.json({ error: "wrong password" }, 401);
    }
    failures.delete(address);
    const expires = time + SIGNED_IN_SECONDS * 1000;
    await setSignedCookie(c, COOKIE, String(expires), key, {
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
      secure,
      maxAge: SIGNED_IN_SECONDS,
    });
    return c.body(null, 204);
  });

  routes.post("/api/logout", (c) => {
    deleteCookie(c, COOKIE, { path: "/", secure });
    return c.body(null, 204);
  });

  const guard = createMiddleware(async (c, next) => {
    const expires = await getSignedCookie(c, key, COOKIE);
    if (!expires || !(Number(expires) > now())) {
      return c.json({ error: "sign in" }, 401);
    }
    await next();
  });

  return { routes, guard };
}
