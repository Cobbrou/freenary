#!/usr/bin/env bun
import { readFileSync, writeFileSync } from "node:fs";

import { Glob } from "bun";
import ts from "typescript";

const BASELINE_FILE = "lint/ui-labels-baseline.json";
const SOURCE_GLOB = "packages/ui/src/**/*.tsx";
const TEST_SUFFIX = ".test.tsx";

export const MESSAGE =
  "Hard-coded interface text in packages/ui: add a key to UiLabels in packages/ui/src/lib/labels.tsx and read it with useUiLabels(), then translate it in apps/web/src/app/ui-labels.ts.";

const LETTER = /[A-Za-z]/u;

const TEXT_ATTRIBUTES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "content",
  "label",
  "placeholder",
  "title",
]);

const PROP_DEFAULT_NAMES = new Set([
  "ariaLabel",
  "label",
  "placeholder",
  "title",
]);

export interface Hit {
  column: number;
  file: string;
  line: number;
}

const firstLetterOffset = (
  text: string,
  start: number,
  end: number
): number => {
  for (let index = start; index < end; index += 1) {
    if (LETTER.test(text.charAt(index))) {
      return index;
    }
  }

  return start;
};

const literalHasLetter = (node: ts.Expression): boolean => {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return LETTER.test(node.text);
  }

  if (ts.isTemplateExpression(node)) {
    return (
      LETTER.test(node.head.text) ||
      node.templateSpans.some((span) => LETTER.test(span.literal.text))
    );
  }

  return false;
};

export const findHits = (sourceText: string, fileName: string): Hit[] => {
  const source = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const hits: Hit[] = [];

  const record = (offset: number): void => {
    const { character, line } = source.getLineAndCharacterOfPosition(offset);

    hits.push({ column: character + 1, file: fileName, line: line + 1 });
  };

  const checkAttribute = (node: ts.JsxAttribute): void => {
    const nameNode = node.name;
    const name = ts.isIdentifier(nameNode)
      ? nameNode.text
      : nameNode.getText(source);

    if (!TEXT_ATTRIBUTES.has(name)) {
      return;
    }

    const value = node.initializer;

    if (!value) {
      return;
    }

    if (ts.isStringLiteral(value)) {
      if (LETTER.test(value.text)) {
        record(node.getStart(source));
      }

      return;
    }

    if (
      ts.isJsxExpression(value) &&
      value.expression &&
      literalHasLetter(value.expression)
    ) {
      record(node.getStart(source));
    }
  };

  const checkBindingDefault = (node: ts.BindingElement): void => {
    const { initializer } = node;

    if (
      !initializer ||
      !ts.isStringLiteral(initializer) ||
      !LETTER.test(initializer.text)
    ) {
      return;
    }

    const nameNode = node.propertyName ?? node.name;

    if (ts.isIdentifier(nameNode) && PROP_DEFAULT_NAMES.has(nameNode.text)) {
      record(node.getStart(source));
    }
  };

  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node)) {
      if (LETTER.test(node.text)) {
        record(firstLetterOffset(sourceText, node.getStart(source), node.end));
      }
    } else if (ts.isJsxAttribute(node)) {
      checkAttribute(node);
    } else if (ts.isBindingElement(node)) {
      checkBindingDefault(node);
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  return hits;
};

export interface Evaluation {
  failures: string[];
  ok: boolean;
}

export const evaluate = (
  hitsByFile: Map<string, Hit[]>,
  baseline: Record<string, number>
): Evaluation => {
  const failures: string[] = [];
  const files = new Set<string>([
    ...hitsByFile.keys(),
    ...Object.keys(baseline),
  ]);

  for (const file of [...files].toSorted()) {
    const hits = hitsByFile.get(file) ?? [];
    const allowed = baseline[file] ?? 0;

    if (hits.length > allowed) {
      for (const hit of hits) {
        failures.push(`${hit.file}:${hit.line}:${hit.column}: ${MESSAGE}`);
      }
    } else if (hits.length < allowed) {
      failures.push(`Lower the baseline for ${file} to ${hits.length}.`);
    }
  }

  return { failures, ok: failures.length === 0 };
};

const collect = (): Map<string, Hit[]> => {
  const hitsByFile = new Map<string, Hit[]>();

  for (const match of new Glob(SOURCE_GLOB).scanSync(".")) {
    const file = match.replaceAll("\\", "/");

    if (file.endsWith(TEST_SUFFIX)) {
      continue;
    }

    const hits = findHits(readFileSync(file, "utf-8"), file);

    if (hits.length > 0) {
      hitsByFile.set(file, hits);
    }
  }

  return hitsByFile;
};

const main = (): number => {
  const hitsByFile = collect();
  const total = [...hitsByFile.values()].reduce(
    (sum, hits) => sum + hits.length,
    0
  );

  if (process.argv.includes("--write-baseline")) {
    const baseline: Record<string, number> = {};

    for (const file of [...hitsByFile.keys()].toSorted()) {
      baseline[file] = (hitsByFile.get(file) ?? []).length;
    }

    writeFileSync(BASELINE_FILE, `${JSON.stringify(baseline, null, 2)}\n`);
    process.stdout.write(
      `ui-labels-check: wrote ${BASELINE_FILE} — ${total} hits across ${hitsByFile.size} files\n`
    );

    return 0;
  }

  const baseline: Record<string, number> = JSON.parse(
    readFileSync(BASELINE_FILE, "utf-8")
  );

  const { failures, ok } = evaluate(hitsByFile, baseline);

  if (!ok) {
    for (const line of failures) {
      process.stderr.write(`ui-labels-check: ${line}\n`);
    }

    return 1;
  }

  process.stdout.write(
    `ui-labels-check: ${total} hits across ${hitsByFile.size} files, baseline clean\n`
  );

  return 0;
};

if (import.meta.main) {
  process.exitCode = main();
}
