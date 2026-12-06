#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";

const RULE_CODE = "freenary(no-local-calendar-math)";
const BASELINE_FILE = "lint/calendar-day-baseline.json";
const ROOT = path.resolve(import.meta.dir, "..");

interface Diagnostic {
  code: string;
  filename: string;
}

interface OxlintReport {
  diagnostics: Diagnostic[];
}

const oxlintRun = spawnSync(
  path.join(ROOT, "node_modules/.bin/oxlint"),
  ["--config", "oxlint.config.ts", "-f", "json", "apps/web", "packages/api"],
  {
    cwd: ROOT,
    encoding: "utf-8",
    env: { ...process.env, CALENDAR_DAY_BASELINE: "off" },
    maxBuffer: 1024 * 1024 * 64,
  }
);

if (oxlintRun.error) {
  process.stderr.write(`${oxlintRun.error.message}\n`);
  process.exit(1);
}

// SAFETY: oxlint -f json emits a report whose shape is OxlintReport.
const report = JSON.parse(oxlintRun.stdout) as OxlintReport;
const counts = new Map<string, number>();

for (const diagnostic of report.diagnostics) {
  if (diagnostic.code === RULE_CODE) {
    counts.set(diagnostic.filename, (counts.get(diagnostic.filename) ?? 0) + 1);
  }
}

const baseline: Record<string, number> = {};

for (const file of [...counts.keys()].toSorted()) {
  baseline[file] = counts.get(file) ?? 0;
}

writeFileSync(
  path.join(ROOT, BASELINE_FILE),
  `${JSON.stringify(baseline, null, 2)}\n`
);

const total = [...counts.values()].reduce((sum, count) => sum + count, 0);

process.stdout.write(
  `Wrote ${BASELINE_FILE}: ${counts.size} files, ${total} violations.\n`
);
