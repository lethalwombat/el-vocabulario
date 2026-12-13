# Spec: password login

**Status:** agreed

## Goal

Keep the general public out of a publicly deployed app. There is one user, so
there is one password and no accounts. This builds what
[architecture.md](../architecture.md) has already decided.

## Behaviour

- Opening the app signed out shows a single password field and a **Sign in**
  button.
- A browser stays signed in for 90 days, across restarts and deploys.
- **Sign out**, at the bottom of the settings page, signs out this browser.
  Unsaved answers are sent first; if that fails, the browser stays signed in
  and says why.
- Changing the password signs out every browser.
- If the sign-in runs out while the app is open, the password is asked for
  again. The current session and unsaved answers are kept, and are saved after
  signing in.

## Password

- Set by the `APP_PASSWORD` environment variable, at least 12 characters.
- In production (`NODE_ENV=production`, as in the image) the server refuses to
  start if it is missing or too short, so a deployment cannot be open by
  mistake.
- In development it is optional: without it there is no login.

## Server

- Every `/api/*` route needs a valid cookie and answers 401 without one, except
  `/api/health`, `/api/login` and `/api/logout`.
- The built client stays public. It holds no words or progress.
- `POST /api/login` with JSON `{ "password": "..." }` sets the cookie, or
  answers 401. `POST /api/logout` clears it.
- The cookie holds an expiry time signed with HMAC, using a key derived from the
  password with scrypt. It is `HttpOnly`, `SameSite=Strict` and, in production,
  `Secure`. Nothing is stored, so there is no schema change.
- After 5 wrong passwords from one address within 15 minutes, further attempts
  from it answer 429 until the time is up. The count is in memory and resets on
  restart.
- The address is the last entry of `X-Forwarded-For`, which the Azure ingress
  adds, or else the socket address. This holds only behind that one proxy.

## Limits

- Signing out clears the cookie but cannot revoke a copy of it. Changing the
  password does.
- An attacker with many addresses gets more attempts. The password length is
  what protects against that.

## Also changes

- `compose.smoke.yaml` sets a test password.
- `compose.yaml` runs the image locally, on `127.0.0.1` only, with a default
  password. The image itself has none.
- `architecture.md`, `README.md` and `CLAUDE.md` describe the login.

## Not included

Usernames, more than one user, changing the password in the app, and the
deployment itself.
