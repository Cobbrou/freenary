import { describe, expect, test } from "bun:test";

import { evaluate, findHits, MESSAGE } from "./ui-labels-check";
import type { Hit } from "./ui-labels-check";

const hitsOf = (source: string): Hit[] => findHits(source, "fixture.tsx");

describe("findHits reports hard-coded interface text", () => {
  test("a visible JSX text node is reported", () => {
    const hits = hitsOf(
      'const C = () => <span className="sr-only">Close</span>;'
    );

    expect(hits).toHaveLength(1);
    expect(hits[0]?.file).toBe("fixture.tsx");
  });

  test("text around an interpolated child is reported", () => {
    const hits = hitsOf(
      "const C = () => <span style={semibold}>Drag</span> to resize;"
    );

    expect(hits.length).toBeGreaterThanOrEqual(1);
  });

  test("a string-literal aria-label is reported", () => {
    const hits = hitsOf('const C = () => <input aria-label="Select row" />;');

    expect(hits).toHaveLength(1);
  });

  test("a template-literal title with letters is reported", () => {
    const hits = hitsOf(`const C = () => <i title={\`Remove \${tag}\`} />;`);

    expect(hits).toHaveLength(1);
  });

  test("a destructured placeholder default is reported", () => {
    const hits = hitsOf('const C = ({ placeholder = "Search…" }) => <i />;');

    expect(hits).toHaveLength(1);
  });
});

describe("findHits ignores translated and empty text", () => {
  test("a labels expression child is not reported", () => {
    expect(hitsOf("const C = () => <i>{labels.close}</i>;")).toHaveLength(0);
  });

  test("a labels expression attribute is not reported", () => {
    expect(
      hitsOf("const C = () => <i aria-label={labels.close} />;")
    ).toHaveLength(0);
  });

  test("whitespace and a space expression are not reported", () => {
    expect(hitsOf('const C = () => <i>   {" "}</i>;')).toHaveLength(0);
  });
});

describe("evaluate ratchets against the baseline", () => {
  const hits = hitsOf('const C = () => <input aria-label="Select row" />;');
  const byFile = new Map<string, Hit[]>([["a.tsx", hits]]);

  test("a file at its baseline count passes", () => {
    expect(evaluate(byFile, { "a.tsx": 1 }).ok).toBe(true);
  });

  test("a file over its baseline fails with the message", () => {
    const over = evaluate(byFile, { "a.tsx": 0 });

    expect(over.ok).toBe(false);
    expect(over.failures.some((line) => line.includes(MESSAGE))).toBe(true);
  });

  test("a file under its baseline asks to lower it", () => {
    const under = evaluate(byFile, { "a.tsx": 3 });

    expect(under.ok).toBe(false);
    expect(under.failures).toContain("Lower the baseline for a.tsx to 1.");
  });
});
