#!/usr/bin/env bun
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { Glob } from "bun";
import ts from "typescript";

const SOURCE_GLOBS = [
  "apps/*/src/**/*.{ts,tsx}",
  "packages/*/src/**/*.{ts,tsx}",
];

const LUCIDE = "lucide-react";
const REMIX = "@remixicon/react";
const KUBAI_LINE = "kubai-icons-react/line";
const KUBAI_OWNER = "packages/ui";

export const MESSAGE = `Import icons from ${KUBAI_LINE}. Run \`bun run icons:kubai\` to rewrite ${LUCIDE} imports; pick a Kubai icon by hand for any name it cannot map.`;

const TYPE_RENAMES: Record<string, string> = {
  LucideIcon: "KubaiIconComponent",
  LucideProps: "KubaiIconProps",
};

export interface Finding {
  file: string;
  line: number;
  message: string;
}

export interface Rewrite {
  findings: Finding[];
  text: string;
}

interface Specifier {
  imported: string;
  isTypeOnly: boolean;
  local: string;
}

const kubaiName = (
  imported: string,
  kubaiExports: ReadonlySet<string>
): string | undefined => {
  const renamed = TYPE_RENAMES[imported];

  if (renamed && kubaiExports.has(renamed)) {
    return renamed;
  }

  if (kubaiExports.has(imported)) {
    return imported;
  }

  const base = imported.replace(/^Lucide(?=[A-Z])/u, "").replace(/Icon$/u, "");

  return [base, `${base}Icon`].find((name) => kubaiExports.has(name));
};

const specifierText = ({ imported, isTypeOnly, local }: Specifier): string =>
  `${isTypeOnly ? "type " : ""}${imported === local ? local : `${imported} as ${local}`}`;

const importText = (
  specifiers: Specifier[],
  module: string,
  typeOnly: boolean
): string =>
  `import ${typeOnly ? "type " : ""}{ ${specifiers.map(specifierText).join(", ")} } from "${module}";`;

const namedSpecifiers = (node: ts.ImportDeclaration): Specifier[] | null => {
  const bindings = node.importClause?.namedBindings;

  if (!bindings || !ts.isNamedImports(bindings) || node.importClause?.name) {
    return null;
  }

  return bindings.elements.map((element) => ({
    imported: (element.propertyName ?? element.name).text,
    isTypeOnly: element.isTypeOnly,
    local: element.name.text,
  }));
};

export const findImports = (
  sourceText: string,
  fileName: string
): Finding[] => {
  const source = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  return source.statements.flatMap((node) => {
    if (
      !ts.isImportDeclaration(node) ||
      !ts.isStringLiteral(node.moduleSpecifier) ||
      ![LUCIDE, REMIX].includes(node.moduleSpecifier.text)
    ) {
      return [];
    }

    const { line } = source.getLineAndCharacterOfPosition(
      node.getStart(source)
    );

    return [
      {
        file: fileName,
        line: line + 1,
        message: `Imports ${node.moduleSpecifier.text}. ${MESSAGE}`,
      },
    ];
  });
};

interface Edit {
  end: number;
  start: number;
  text: string;
}

interface LucideSplit {
  kept: Specifier[];
  moved: Specifier[];
}

const splitLucideImport = (
  specifiers: Specifier[],
  typeOnly: boolean,
  kubaiExports: ReadonlySet<string>
): LucideSplit => {
  const kept: Specifier[] = [];
  const moved: Specifier[] = [];

  for (const specifier of specifiers) {
    const name = kubaiName(specifier.imported, kubaiExports);

    if (name) {
      moved.push({
        ...specifier,
        imported: name,
        isTypeOnly: typeOnly || specifier.isTypeOnly,
      });
    } else {
      kept.push(specifier);
    }
  }

  return { kept, moved };
};

const applyEdits = (sourceText: string, edits: Edit[]): string => {
  let text = sourceText;

  for (const edit of edits.toSorted((a, b) => b.start - a.start)) {
    const end =
      edit.text === "" && text.charAt(edit.end) === "\n"
        ? edit.end + 1
        : edit.end;

    text = text.slice(0, edit.start) + edit.text + text.slice(end);
  }

  return text;
};

const moduleOf = (node: ts.Statement): string | undefined =>
  ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)
    ? node.moduleSpecifier.text
    : undefined;

const isNamedKubaiImport = (node: ts.Statement): node is ts.ImportDeclaration =>
  moduleOf(node) === KUBAI_LINE &&
  ts.isImportDeclaration(node) &&
  !node.importClause?.isTypeOnly &&
  namedSpecifiers(node) !== null;

export const rewrite = (
  sourceText: string,
  fileName: string,
  kubaiExports: ReadonlySet<string>
): Rewrite => {
  const source = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const findings: Finding[] = [];
  const edits: Edit[] = [];
  const moved: Specifier[] = [];

  const report = (node: ts.Node, message: string): void => {
    const { line } = source.getLineAndCharacterOfPosition(
      node.getStart(source)
    );

    findings.push({
      file: fileName,
      line: line + 1,
      message: `${message} ${MESSAGE}`,
    });
  };

  for (const node of source.statements) {
    const module = moduleOf(node);

    if (module === REMIX) {
      report(
        node,
        `${REMIX} names do not match Kubai's: replace these icons by hand.`
      );
    }

    if (module !== LUCIDE || !ts.isImportDeclaration(node)) {
      continue;
    }

    const specifiers = namedSpecifiers(node);

    if (!specifiers) {
      report(node, `Only named ${LUCIDE} imports can be rewritten.`);

      continue;
    }

    const typeOnly = node.importClause?.isTypeOnly ?? false;
    const split = splitLucideImport(specifiers, typeOnly, kubaiExports);

    for (const specifier of split.kept) {
      report(node, `Kubai has no line icon named after ${specifier.imported}.`);
    }

    moved.push(...split.moved);
    edits.push({
      end: node.getEnd(),
      start: node.getStart(source),
      text:
        split.kept.length > 0 ? importText(split.kept, LUCIDE, typeOnly) : "",
    });
  }

  const kubaiImport = source.statements.find(isNamedKubaiImport);
  const [firstEdit] = edits;

  if (moved.length > 0 && kubaiImport) {
    edits.push({
      end: kubaiImport.getEnd(),
      start: kubaiImport.getStart(source),
      text: importText(
        [...(namedSpecifiers(kubaiImport) ?? []), ...moved],
        KUBAI_LINE,
        false
      ),
    });
  } else if (moved.length > 0 && firstEdit) {
    firstEdit.text = [importText(moved, KUBAI_LINE, false), firstEdit.text]
      .filter(Boolean)
      .join("\n");
  }

  return { findings, text: applyEdits(sourceText, edits) };
};

const sourceFiles = (): string[] =>
  SOURCE_GLOBS.flatMap((pattern) => [...new Glob(pattern).scanSync(".")]).map(
    (file) => file.replaceAll("\\", "/")
  );

const loadKubaiExports = async (): Promise<Set<string>> => {
  const entry = Bun.resolveSync(
    KUBAI_LINE,
    path.join(process.cwd(), KUBAI_OWNER)
  );

  const iconModule: object = await import(entry);
  const declarations = readFileSync(entry.replace(/\.js$/u, ".d.ts"), "utf-8");
  const typeNames = [...declarations.matchAll(/\b(?<name>Kubai\w+)\b/gu)].map(
    (match) => match.groups?.name ?? ""
  );

  return new Set([...Object.keys(iconModule), ...typeNames]);
};

const main = async (): Promise<number> => {
  const write = process.argv.includes("--write");
  const kubaiExports = write ? await loadKubaiExports() : new Set<string>();
  const findings: Finding[] = [];
  let rewrittenFiles = 0;

  for (const file of sourceFiles()) {
    const original = readFileSync(file, "utf-8");

    if (!original.includes(LUCIDE) && !original.includes(REMIX)) {
      continue;
    }

    if (!write) {
      findings.push(...findImports(original, file));

      continue;
    }

    const migration = rewrite(original, file, kubaiExports);

    if (migration.text !== original) {
      writeFileSync(file, migration.text);
      rewrittenFiles += 1;
    }

    findings.push(...migration.findings);
  }

  if (write) {
    process.stdout.write(
      `kubai-icons: rewrote ${rewrittenFiles} files; run \`bun run fix\` to format them\n`
    );
  }

  for (const finding of findings) {
    process.stderr.write(
      `kubai-icons: ${finding.file}:${finding.line}: ${finding.message}\n`
    );
  }

  if (findings.length > 0) {
    return 1;
  }

  if (!write) {
    process.stdout.write(
      "kubai-icons: no lucide-react or @remixicon/react imports\n"
    );
  }

  return 0;
};

if (import.meta.main) {
  process.exitCode = await main();
}
