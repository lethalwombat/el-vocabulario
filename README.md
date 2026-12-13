# El Vocabulario

A personal Spanish vocabulary trainer: short sessions on a phone, multiple
choice or typed answers, and spaced repetition. See
[the spec](docs/specs/practice-ui.md).

## Requirements

- Node 26 (see `.nvmrc`; 24 or newer works)
- pnpm 11
- Docker, for the container smoke test only

## Getting started

```sh
pnpm install
pnpm import-words path/to/dictionary.json
pnpm dev
```

Then open http://localhost:5173.

The word list is not in the repository. It is a JSON array of entries with
`rank`, `word`, `pos`, `definition`, `example_es` and `example_en`. Importing
again updates words and keeps your progress.

To ask for a password, set `APP_PASSWORD`. It is optional in development and
required, with at least 12 characters, when `NODE_ENV=production` as in the
container image.

## Running in Docker

```sh
docker compose up --build
```

Then open http://localhost:3000 and sign in with `local-only-password`, or set
`APP_PASSWORD` to use your own. `APP_PORT` changes the port. This is for your
machine only: the image has no default password, so a deployment takes the one
you supply. The data is kept in a Docker volume, without replication. To load
words into it:

```sh
docker compose run --rm \
  -v ./scripts:/app/scripts:ro -v ./dictionary.json:/app/dictionary.json:ro \
  app node scripts/import-words.ts
```

| Command      | What it does                              |
| ------------ | ----------------------------------------- |
| `pnpm check` | Lint, typecheck and tests                 |
| `pnpm build` | Build the client into `dist/`             |
| `pnpm start` | Serve the built app on port 3000          |
| `pnpm smoke` | Build the image and test database restore |

See [docs/architecture.md](docs/architecture.md) for design decisions.

## Contributing

Commits and PR titles follow Conventional Commits. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Working with Claude Code

- `CLAUDE.md` holds the commands and conventions Claude cannot infer from code.
- `.claude/rules/` holds rules that load only for matching files.
- `.claude/settings.json` sets shared permissions and three hooks: ask about an
  unclear request before acting on it, format after each edit, and `pnpm check`
  before Claude finishes a turn with changes. The last two need `jq`.

Keep `CLAUDE.md` short. Add a line when Claude gets the same thing wrong twice.

## License

[MIT](LICENSE)
