import { describe, expect, it } from "bun:test";

import { uncovered } from "./storybook-coverage";

const source = {
  glob: "apps/web/src/**/*.tsx",
  ignore: ["apps/web/src/paraglide/**"],
  root: "apps/web/src/",
  stories: "apps/storybook/src/web/",
};

const existing = (paths: readonly string[]) => (path: string) =>
  paths.includes(path);

describe("uncovered", () => {
  it("accepts a component with a story at the mirrored path", () => {
    expect(
      uncovered(
        ["apps/web/src/shared/ui/badge.tsx"],
        source,
        existing(["apps/storybook/src/web/shared/ui/badge.stories.tsx"])
      )
    ).toEqual([]);
  });

  it("accepts a container whose sibling view has a story", () => {
    expect(
      uncovered(
        ["apps/web/src/pages/home/ui/home-goals.tsx"],
        source,
        existing([
          "apps/web/src/pages/home/ui/home-goals-view.tsx",
          "apps/storybook/src/web/pages/home/ui/home-goals-view.stories.tsx",
        ])
      )
    ).toEqual([]);
  });

  it("flags a container whose view has no story", () => {
    expect(
      uncovered(
        ["apps/web/src/pages/home/ui/home-goals.tsx"],
        source,
        existing(["apps/web/src/pages/home/ui/home-goals-view.tsx"])
      )
    ).toEqual(["apps/web/src/pages/home/ui/home-goals.tsx"]);
  });

  it("skips tests and ignored folders", () => {
    expect(
      uncovered(
        [
          "apps/web/src/shared/ui/badge.test.tsx",
          "apps/web/src/paraglide/messages.tsx",
        ],
        source,
        existing([])
      )
    ).toEqual([]);
  });
});
