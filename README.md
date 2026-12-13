# El Vocabulario

A personal Spanish vocabulary trainer. Early setup: there is no trainer yet,
only the project skeleton.

## Requirements

- Node 26 (see `.nvmrc`; 24 or newer works)
- pnpm 11
- Docker, for the container smoke test only

## Getting started

```sh
pnpm install
pnpm dev
```

Then open http://localhost:5173.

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
- `.claude/settings.json` sets shared permissions and two hooks: format after
  each edit, and `pnpm check` before Claude finishes a turn with changes.
  The hooks need `jq`.

Keep `CLAUDE.md` short. Add a line when Claude gets the same thing wrong twice.

## License

[MIT](LICENSE)
