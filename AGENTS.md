# AGENTS.md

Freenary is a self-hosted personal finance app: a Bun + Turborepo monorepo with an Elysia/oRPC API server (`apps/server`), a TanStack Start web app (`apps/web`), shared packages (`packages/*`) and a docs site (`apps/fumadocs`) that renders `docs/`.

Read only what your task needs. Start from the table, follow links from there.

## Where to look

| Task | Read first |
| --- | --- |
| Understand the system | [docs/explanation/architecture.md](docs/explanation/architecture.md) |
| Run the code locally | [docs/how-to/contribute/run-from-source.md](docs/how-to/contribute/run-from-source.md) |
| Lint, format, layers, i18n, Effect, tests | [docs/reference/code-conventions.md](docs/reference/code-conventions.md) |
| Run the same checks as CI | [docs/how-to/contribute/run-checks.md](docs/how-to/contribute/run-checks.md) |
| Add or change an environment variable | [docs/how-to/contribute/add-an-environment-variable.md](docs/how-to/contribute/add-an-environment-variable.md) |
| Change the database schema | [docs/how-to/contribute/change-the-database-schema.md](docs/how-to/contribute/change-the-database-schema.md) |
| Add an API procedure | [docs/how-to/contribute/add-an-api-procedure.md](docs/how-to/contribute/add-an-api-procedure.md) |
| Add a bank provider | [docs/how-to/contribute/add-a-bank-provider.md](docs/how-to/contribute/add-a-bank-provider.md) |
| Add or change a component, or its story | [docs/how-to/contribute/write-a-story.md](docs/how-to/contribute/write-a-story.md) |
| Change behaviour a page documents | [docs/how-to/contribute/update-the-docs.md](docs/how-to/contribute/update-the-docs.md) |
| Settings saved in the app vs environment | [docs/explanation/settings-sources.md](docs/explanation/settings-sources.md) |
| Categorisation pipeline | [docs/explanation/categorisation.md](docs/explanation/categorisation.md) |
| Open a pull request | [docs/how-to/contribute/open-a-pull-request.md](docs/how-to/contribute/open-a-pull-request.md) |
| Issues, labels, triage | [.github/triage/issue-tracker.md](.github/triage/issue-tracker.md), [.github/triage/triage-labels.md](.github/triage/triage-labels.md), [.github/triage/triage.md](.github/triage/triage.md) |
| Self-hosting questions | [docs/index.md](docs/index.md) or [docs/llms.txt](docs/llms.txt) |

## Commands you will use

```bash
bun install
bun run dev:up          # full dev stack in Docker (see run-from-source.md)
bun run check           # Ultracite: Oxlint + Oxfmt
bun run check-types
bun run check:fsd       # Feature-Sliced Design layers (apps/web, apps/fumadocs)
bun test <path>         # CI runs only packages/api tests
bun run env:sync        # regenerate .env.example + docs/reference/configuration.md
bun run docs:generate   # regenerate docs/reference/{api,commands,compose-files}.md and openapi.json
bun run docs:check      # docs links, anchors, frontmatter, meta.json, llms.txt, generated files
```

Every script: [docs/reference/commands.md](docs/reference/commands.md).

## Rules that are easy to miss

| Rule | Enforced by |
| --- | --- |
| Pull requests target `dev`. | Judgment — `openbot-review` only reviews PRs to `dev`. |
| Attach screenshots with `gh pr create --attach <file>`, `gh pr edit --attach` or `gh pr comment --attach` ([docs](https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli)); never commit images or push a branch to host them. | Nothing yet — judgment. |
| Never hand-edit generated files: `.env.example`, `docs/reference/{configuration,api,commands,compose-files}.md`, `docs/reference/openapi.json`, `apps/web/src/paraglide/`, `routeTree.gen.ts`. | `lefthook` pre-commit regenerates them; `bun run docs:check` and `bun run env:check` in CI. |
| A change to documented behaviour updates `docs/` in the same PR; keep each page to one Diátaxis type and state only what the code shows. | `bun run docs:check` for links and generated pages; the rest is judgment. |
| Every user-facing string in `apps/web` is a key in both `apps/web/messages/en.json` and `fr.json`. | Judgment — the two have never drifted. |
| No code comments, except the exceptions in code-conventions.md. | `oxslop/no-comments` via `bun run check`. |
| `packages/ui` interface text goes through `UiLabels`, not hard-coded English. | `scripts/ui-labels-check.ts` via `bun run check`. |
| Every `.tsx` in `apps/web/src` and `packages/ui/src` has a story at the mirrored path in `apps/storybook/src`, or an exemption with a reason. A story never mocks: split the component into a container and a `-view.tsx` instead. | `scripts/storybook-coverage.ts` via `bun run check`; mocks, judgment. |
| A change to a component updates its stories in the same PR: a story for each state it adds, and the stories of the states it changes. | The `storybook` CI job fails on a story the change breaks; the rest is judgment, prompted by the PR template's Notes. |
| `apps/web` reaches Web Storage through `safeLocalStorage`/`safeSessionStorage` from `@/shared/lib/browser`, never raw `localStorage`/`sessionStorage`. | `safe-storage/no-raw-web-storage` via `bun run check`. |
