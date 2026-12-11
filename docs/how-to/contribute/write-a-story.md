---
title: Write a story
description: Add a Storybook story for a component without mocks, and keep the story coverage check passing.
---

This page helps you add a story to `apps/storybook`, the Storybook that shows every component of `apps/web` and `packages/ui`. A story renders a component from plain props, with no mocked module, request or hook. A component that needs a mock to render gets split instead: a container that fetches, and a view that only renders.

Each push to `dev` publishes the Storybook to <https://suiramdev.github.io/freenary/storybook/> through the `Pages` workflow (`.github/workflows/storybook-pages.yml`).

## Before you start

- A working clone, as in [Run from source](run-from-source.md).
- The component's file, under `apps/web/src` or `packages/ui/src`.
- For the story tests, Chromium for Playwright, installed once:

  ```bash
  (cd apps/storybook && bunx playwright install chromium)
  ```

## Steps

1. Find the story's path. It mirrors the component's path, under `apps/storybook/src/web/` for `apps/web/src/` and under `apps/storybook/src/ui/` for `packages/ui/src/`. The story of `apps/web/src/pages/goals/ui/goals-page-view.tsx` is `apps/storybook/src/web/pages/goals/ui/goals-page-view.stories.tsx`.

2. If the component calls `useQuery`, `useMutation`, a server function or any hook that reaches the API, split it in two files next to each other:

   - `<name>-view.tsx` exports `<Name>View`. It takes data, `on<Event>` callbacks and slots as props, and renders them. It calls no data hook.
   - `<name>.tsx` keeps the component's name and file. It calls the hooks and renders `<Name>View`.

   Write the story for the view only. The coverage check counts `<name>.tsx` as covered when `<name>-view.tsx` has a story.

   A query passed to a view is a `WidgetQuery<T>` from `@/widgets/dashboard` (`data`, `isError`, `isPending`, `isRetrying`, `handleRetry`); `widgetQuery(useQuery(...))` builds one in the container. A child that fetches its own data goes in as a `ReactNode` slot or a `render<Part>` prop, so the view never imports it. `apps/web/src/pages/goals/ui/goals-page.tsx` and `goals-page-view.tsx` show both.

3. Write the story in CSF Factories format:

   ```tsx title="apps/storybook/src/web/pages/goals/ui/goals-page-view.stories.tsx"
   import preview from "#.storybook/preview";
   import { goals } from "#src/web/entities/savings-goal/fixtures";
   import { failed, loading, ready } from "#src/web/widgets/dashboard/fixtures";
   import { GoalsPageView } from "@/pages/goals/ui/goals-page-view";

   const meta = preview.meta({
     args: { goals: ready({ currency: "EUR", goals }), renderDialog },
     component: GoalsPageView,
     title: "App/Pages/Goals/Goals page",
   });

   export const Goals = meta.story({});

   export const Loading = meta.story({ args: { goals: loading() } });

   export const Failed = meta.story({ args: { goals: failed() } });
   ```

   `ready`, `loading` and `failed` build a `WidgetQuery` in each state. `renderDialog`, defined above `meta` in the same file, renders the dialog's views with `fn()` callbacks.

   - Titles start with `Atoms/`, `Molecules/` or `Organisms/` for `packages/ui`, and with `App/<Layer>/<Slice>/` for `apps/web`, the layer being `Shell`, `Pages`, `Widgets`, `Features`, `Entities` or `Shared`.
   - Callbacks are `fn()` from `storybook/test`, so the Actions panel logs them.
   - A controlled component gets a small wrapper with `useState` in the story file, so its controls work.
   - Data used by more than one story goes in a `fixtures.ts` (or `fixtures.tsx`) in the nearest folder, imported through `#src/...`. A story file exports stories only.
   - A `play` function checks what the story is for, with `canvas` and `userEvent`. Content in a portal (a dialog, a popover, a toast) is under `within(canvasElement.ownerDocument.body)`.

4. Every story renders inside the providers of `apps/storybook/.storybook/story-providers.tsx`: a TanStack Router memory history, Paraglide in the toolbar's language, `next-themes` in the toolbar's theme, `SizeProvider` and `UiLabelsProvider`. A component that reads the current route takes it from `parameters.path`:

   ```tsx
   const meta = preview.meta({ parameters: { path: "/ask/november" }, ... });
   ```

5. Open Storybook and look at the story in both languages and both themes:

   ```bash
   (cd apps/storybook && bun run storybook)
   ```

   It serves `http://localhost:6006`.

6. If a file renders nothing worth a story on its own, such as a route composition root, a provider or an internal part of a primitive, exempt it in `apps/storybook/story-coverage.json` with the reason:

   ```json title="apps/storybook/story-coverage.json"
   {
     "exempt": {
       "apps/web/src/pages/home/ui/home-page.tsx": "Route composition root: lays out home containers whose views have stories."
     }
   }
   ```

   A key is a path or a glob from the repository root. A key that matches no file without a story fails the check, so remove it once the file has one.

## Check that it works

Run the story tests: each story renders in Chromium and runs its `play` function.

```bash
(cd apps/storybook && bun run test src/web/pages/goals)
```

Then the coverage check, which `bun run check` also runs:

```bash
bun scripts/storybook-coverage.ts
```

It prints nothing and exits with status 0. On a failure it prints the files and a hint, and exits with status 1.

## If something goes wrong

- `<file>: no story` → add a story at the mirrored path, split the component as in step 2, or exempt it as in step 6.
- `apps/storybook/story-coverage.json: "<key>" exempts nothing; remove it.` → the file moved or now has a story. Remove or update the key.
- The story needs `vi.mock`, a fake `QueryClient` or a stubbed `fetch` to render → the component still fetches. Split it as in step 2.
- `browserType.launch: Executable doesn't exist` → install Chromium as in [Before you start](#before-you-start).

## Related

- [Code conventions](../../reference/code-conventions.md)
- [Run the checks](run-checks.md)
