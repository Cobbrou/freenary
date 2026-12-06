import { describe, expect, test } from "bun:test";

import { findImports, rewrite } from "./kubai-icons";

const KUBAI = new Set([
  "ChevronDown",
  "ChevronDownIcon",
  "KubaiIconComponent",
  "Search",
  "SearchIcon",
  "X",
]);

const rewriteOf = (source: string) => rewrite(source, "fixture.tsx", KUBAI);

describe("rewrite moves lucide-react imports to Kubai line icons", () => {
  test("names Kubai shares with Lucide move unchanged", () => {
    const { findings, text } = rewriteOf(
      'import { ChevronDownIcon, X } from "lucide-react";\nconst a = 1;\n'
    );

    expect(findings).toEqual([]);
    expect(text).toBe(
      'import { ChevronDownIcon, X } from "kubai-icons-react/line";\nconst a = 1;\n'
    );
  });

  test("a Lucide-prefixed name keeps its local binding", () => {
    const { text } = rewriteOf('import { LucideSearch } from "lucide-react";');

    expect(text).toBe(
      'import { Search as LucideSearch } from "kubai-icons-react/line";'
    );
  });

  test("the LucideIcon type becomes KubaiIconComponent", () => {
    const { text } = rewriteOf(
      'import type { LucideIcon } from "lucide-react";'
    );

    expect(text).toBe(
      'import { type KubaiIconComponent as LucideIcon } from "kubai-icons-react/line";'
    );
  });

  test("moved icons join an existing Kubai line import", () => {
    const { text } = rewriteOf(
      'import { Search } from "kubai-icons-react/line";\nimport { X } from "lucide-react";\n'
    );

    expect(text).toBe('import { Search, X } from "kubai-icons-react/line";\n');
  });

  test("a name Kubai lacks stays on lucide-react and is reported", () => {
    const { findings, text } = rewriteOf(
      'import { Loader2, X } from "lucide-react";'
    );

    expect(text).toBe(
      'import { X } from "kubai-icons-react/line";\nimport { Loader2 } from "lucide-react";'
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.message).toContain("Loader2");
  });

  test("a Remix Icon import is reported, not rewritten", () => {
    const source = 'import { RiCloseLine } from "@remixicon/react";';
    const { findings, text } = rewriteOf(source);

    expect(text).toBe(source);
    expect(findings).toHaveLength(1);
  });
});

describe("findImports reports the old icon libraries", () => {
  test("each lucide-react or @remixicon/react import is reported", () => {
    const findings = findImports(
      'import { X } from "lucide-react";\nimport { RiAddLine } from "@remixicon/react";\nimport { Y } from "kubai-icons-react/line";',
      "fixture.tsx"
    );

    expect(findings.map((finding) => finding.line)).toEqual([1, 2]);
  });
});
