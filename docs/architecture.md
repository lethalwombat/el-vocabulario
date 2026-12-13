# Architecture and decisions

## Purpose

A Spanish vocabulary trainer for personal use by one person, with English as
the language of the interface and translations.

## Shape

One container serves both the built React client and the JSON API (`/api/*`)
from a Hono server. Data lives in SQLite.

## Hosting and data

- **Azure Container Apps**, one replica.
- **SQLite + Litestream + Azure Blob Storage**, chosen to keep cost low for a
  single user. The live database is on the container's ephemeral disk;
  Litestream streams changes to a blob container and restores from it when a
  new container starts. The app never reads from Blob Storage itself.

## Access

The app's own password login, with the password supplied as `APP_PASSWORD`. One
user, so no accounts. Sign-in attempts are rate limited and the session is a
signed, secure, HTTP-only cookie; nothing about it is stored. In production the
server refuses to start without a password of at least 12 characters. See
[the spec](specs/password-login.md).

## Constraints for the deployment work (not yet built)

1. **Scale:** `maxReplicas: 1`. Two writers on one replica path can leave a
   backup that cannot be restored.
2. **Deploys must not overlap.** By default Container Apps keeps the old
   revision running until the new one is ready. The new one would restore a
   copy while the old one still accepts writes, and both would replicate to the
   same path. The deploy workflow has to stop the old revision first and accept
   a short outage.
3. **Identity:** give the app a managed identity with the _Storage Blob Data
   Contributor_ role on the storage account. Do not set an account key or
   endpoint. A user-assigned identity also needs `AZURE_CLIENT_ID`.
4. **Settings:** `LITESTREAM_AZURE_ACCOUNT_NAME` and
   `LITESTREAM_AZURE_CONTAINER`. The blob container must already exist.
5. **Ingress:** port 3000, HTTPS only. It must be the only proxy in front of
   the app, as sign-in limits go by the address it adds to `X-Forwarded-For`.
6. **Password:** supply `APP_PASSWORD` as a Container Apps secret.

## Known limits

- On a brand-new database, a write made in roughly the first second after
  startup is lost if the container also stops before Litestream's first poll.
  This can only happen before the first backup exists. After a restore, the
  shutdown sync covers immediate writes.
- A crash or forced kill can lose the last moments of writes that had not yet
  been uploaded (the sync interval is about 1 s).
- `pnpm smoke` uses an emulator and an account key. Managed identity and the
  Azure role assignment are untested until the first real deployment.

## References

- https://litestream.io/guides/azure/
- https://litestream.io/tips/
- https://learn.microsoft.com/en-us/azure/container-apps/revisions
