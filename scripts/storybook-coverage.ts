#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";

import { Glob } from "bun";

const EXEMPTIONS_FILE = "apps/storybook/story-coverage.json";

interface Source {
  glob: string;
  ignore: readonly string[];
  root: string;
  stories: string;
}

const SOURCES: readonly Source[] = [
  {
    glob: "apps/web/src/**/*.tsx",
    ignore: ["apps/web/src/paraglide/**", "apps/web/src/app/routes/**"],
    root: "apps/web/src/",
    stories: "apps/storybook/src/web/",
  },
  {
    glob: "packages/ui/src/**/*.tsx",
    ignore: [],
    root: "packages/ui/src/",
    stories: "apps/storybook/src/ui/",
  },
];

export const MESSAGE =
  "Every component needs a story. Add one at the mirrored path under apps/storybook/src, split data fetching into a `-view.tsx` with a story, or exempt the file with a reason in apps/storybook/story-coverage.json. See docs/how-to/contribute/write-a-story.md.";

const storyOf = (source: Source, file: string) =>
  `${source.stories}${file.slice(source.root.length, -".tsx".length)}.stories.tsx`;

const viewOf = (file: string) => `${file.slice(0, -".tsx".length)}-view.tsx`;

const isIgnored = (source: Source, file: string) =>
  file.endsWith(".test.tsx") ||
  source.ignore.some((pattern) => new Glob(pattern).match(file));

export const uncovered = (
  files: readonly string[],
  source: Source,
  exists: (path: string) => boolean
): string[] =>
  files.filter((file) => {
    if (isIgnored(source, file) || exists(storyOf(source, file))) {
      return false;
    }

    const view = viewOf(file);

    return !(exists(view) && exists(storyOf(source, view)));
  });

const exemptionPatterns = (): string[] => {
  const parsed: { exempt?: Record<string, string> } = JSON.parse(
    readFileSync(EXEMPTIONS_FILE, "utf-8")
  );

  return Object.keys(parsed.exempt ?? {});
};

const main = () => {
  const patterns = exemptionPatterns();
  const used = new Set<string>();
  const missing: string[] = [];

  for (const source of SOURCES) {
    const files = [...new Glob(source.glob).scanSync(".")].toSorted();

    for (const file of uncovered(files, source, existsSync)) {
      const exemption = patterns.find((pattern) =>
        new Glob(pattern).match(file)
      );

      if (exemption === undefined) {
        missing.push(file);
      } else {
        used.add(exemption);
      }
    }
  }

  const stale = patterns.filter((pattern) => !used.has(pattern));

  for (const file of missing) {
    console.error(`${file}: no story`);
  }

  for (const pattern of stale) {
    console.error(
      `${EXEMPTIONS_FILE}: "${pattern}" exempts nothing; remove it.`
    );
  }

  if (missing.length > 0 || stale.length > 0) {
    console.error(`\n${MESSAGE}`);
    process.exit(1);
  }
};

if (import.meta.main) {
  main();
}
