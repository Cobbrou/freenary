#!/usr/bin/env bun
import path from "node:path";

const RULE = "no-swallowed-rejection";
const repoRoot = path.resolve(import.meta.dir, "..");

const baselineFile = path.resolve(
  repoRoot,
  "lint/swallowed-rejection-baseline.json"
);

interface OxlintDiagnostic {
  code?: string;
  filename?: string;
}

interface OxlintReport {
  diagnostics: OxlintDiagnostic[];
}

const oxlint = Bun.spawnSync(
  [
    "node_modules/.bin/oxlint",
    "-c",
    "oxlint.config.ts",
    "-f",
    "json",
    "apps",
    "packages",
  ],
  {
    cwd: repoRoot,
    env: { ...process.env, SWALLOWED_REJECTION_REGEN: "1" },
    stderr: "inherit",
  }
);

const output = oxlint.stdout.toString().trim();

if (output === "") {
  throw new Error("oxlint produced no JSON output");
}

// SAFETY: oxlint -f json emits a report whose diagnostics we read only through optional fields
const { diagnostics } = JSON.parse(output) as OxlintReport;

const counts = new Map<string, number>();

for (const diagnostic of diagnostics) {
  if (diagnostic.code?.includes(RULE) && diagnostic.filename) {
    counts.set(diagnostic.filename, (counts.get(diagnostic.filename) ?? 0) + 1);
  }
}

const baseline = Object.fromEntries(
  [...counts.entries()].toSorted(([first], [second]) =>
    first.localeCompare(second)
  )
);

let total = 0;

for (const count of counts.values()) {
  total += count;
}

await Bun.write(baselineFile, `${JSON.stringify(baseline, null, 2)}\n`);

process.stdout.write(
  `Wrote ${counts.size} files (${total} allowed violations) to lint/swallowed-rejection-baseline.json\n`
);
