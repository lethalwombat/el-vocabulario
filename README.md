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
