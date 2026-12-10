import { describe, expect, it } from "bun:test";

import { parseManualCsv } from "./manual-csv";
import { MAX_MANUAL_CSV_ROWS } from "./manual-transaction";

const HEADER = "date,amount,description";

const read = (lines: string, currency = "EUR") =>
  parseManualCsv(`${HEADER}\n${lines}`, currency);

const problemsOf = (lines: string) =>
  read(lines).errors.map(({ line, problem }) => ({ line, problem }));

describe("parseManualCsv", () => {
  it("reads comma and semicolon files, quotes and decimal commas", () => {
    const comma = parseManualCsv(
      'date,amount,description,counterparty,Category\n2026-12-01,-12.50,"Bread, butter",Bakery,Groceries\r\n2026-12-02,1500,Salary,,\n',
      "EUR"
    );

    const semicolon = parseManualCsv(
      '﻿Date;Amount;Description\n2026-12-01;-12,50;"He said ""hi"""\n',
      "EUR"
    );

    expect(comma.errors).toEqual([]);
    expect(comma.rows).toMatchObject([
      {
        amountMinor: -1250,
        category: "groceries",
        counterpartyName: "Bakery",
        date: "2026-12-01",
        description: "Bread, butter",
      },
      {
        amountMinor: 150_000,
        category: null,
        counterpartyName: null,
        description: "Salary",
      },
    ]);

    expect(semicolon.rows).toMatchObject([
      { amountMinor: -1250, description: 'He said "hi"' },
    ]);
  });

  it("gives the same id to the same row, and a new one to its repeat", () => {
    const line = "2026-12-01,-3,Coffee";
    const once = parseManualCsv(`date,amount,description\n${line}\n`, "EUR");
    const twice = parseManualCsv(
      `date,amount,description\n${line}\n${line}\n`,
      "EUR"
    );

    const ids = twice.rows.map((row) => row.providerTransactionId);

    expect(ids[0]).toBe(once.rows[0]?.providerTransactionId ?? "");
    expect(new Set(ids).size).toBe(2);
  });

  it("reports each bad line and a missing column", () => {
    const bad = parseManualCsv(
      "date,amount,description,category\n01/12/2026,-3,Coffee,\n2026-02-30,0,,\n2026-12-01,abc,Tea,snacks\n",
      "EUR"
    );

    expect(bad.rows).toEqual([]);
    expect(bad.errors).toEqual([
      { line: 2, problem: "bad-date", value: "" },
      { line: 3, problem: "bad-date", value: "" },
      { line: 3, problem: "bad-amount", value: "" },
      { line: 3, problem: "no-description", value: "" },
      { line: 4, problem: "bad-amount", value: "" },
      { line: 4, problem: "unknown-category", value: "snacks" },
    ]);

    expect(parseManualCsv("date,amount\n", "EUR").errors).toEqual([
      { line: 1, problem: "missing-columns", value: "description" },
    ]);
  });

  it("refuses a line whose cells do not match the header", () => {
    expect(
      problemsOf("2026-12-01,-12,50,Bread\n2026-12-02,-3\n2026-12-03,-3,Tea")
    ).toEqual([
      { line: 2, problem: "cell-count" },
      { line: 3, problem: "cell-count" },
    ]);
  });

  it("keeps a quote inside a cell as text", () => {
    const { errors, rows } = read(
      '2026-12-01,-12,Tea 12" pot\n2026-12-02,-3,Coffee'
    );

    expect(errors).toEqual([]);
    expect(rows.map((row) => row.description)).toEqual([
      'Tea 12" pot',
      "Coffee",
    ]);
  });

  it("reports a quote that is never closed, or closed too early", () => {
    expect(problemsOf('2026-12-01,-3,"Tea\n2026-12-02,-3,Coffee')).toEqual([
      { line: 2, problem: "bad-quote" },
    ]);

    expect(problemsOf('2026-12-01,-3,"Tea" time')).toEqual([
      { line: 2, problem: "bad-quote" },
    ]);
  });

  it("numbers the lines of the file, past a cell on several lines", () => {
    const { errors, rows } = read(
      '2026-12-01,-3,"Tea\r\nand cake"\r\nyesterday,-3,Coffee'
    );

    expect(rows[0]?.description).toBe("Tea\nand cake");
    expect(errors).toMatchObject([{ line: 4, problem: "bad-date" }]);
  });

  it.each([
    "0x1F",
    "1e3",
    "12.345",
    "1 500",
    "1,500.00",
    "Infinity",
    "9".repeat(17),
  ])("refuses %s as an amount", (amount) => {
    expect(problemsOf(`2026-12-01,"${amount}",Tea`)).toEqual([
      { line: 2, problem: "bad-amount" },
    ]);
  });

  it("takes as many decimals as the currency has", () => {
    expect(read("2026-12-01,12.5,Tea", "JPY").errors).toMatchObject([
      { problem: "bad-amount" },
    ]);

    expect(read("2026-12-01,12.345,Tea", "BHD").rows).toMatchObject([
      { amountMinor: 12_345 },
    ]);
  });

  it("keeps every digit of an amount as large as a number holds", () => {
    expect(
      read(
        "2026-12-01,-90071992547409.91,House\n2026-12-02,90071992547409.89,Sale"
      ).rows
    ).toMatchObject([
      { amountMinor: -9_007_199_254_740_991 },
      { amountMinor: 9_007_199_254_740_989 },
    ]);

    expect(problemsOf("2026-12-01,90071992547409.92,House")).toEqual([
      { line: 2, problem: "bad-amount" },
    ]);
  });

  it("refuses amounts that add up past what a number holds", () => {
    const half = "2026-12-01,50000000000000,House\n";

    expect(problemsOf(half.repeat(2))).toEqual([
      { line: 3, problem: "total-too-large" },
    ]);
  });

  it("refuses a file that holds only its header", () => {
    expect(problemsOf(" \n,,\n")).toEqual([{ line: 1, problem: "no-rows" }]);
  });

  it("refuses too many rows and too many columns", () => {
    expect(
      problemsOf("2026-12-01,-3,Tea\n".repeat(MAX_MANUAL_CSV_ROWS + 1))
    ).toEqual([{ line: MAX_MANUAL_CSV_ROWS + 2, problem: "too-many-rows" }]);

    const wide = `${",".repeat(500_000)}${HEADER}\n${"x\n".repeat(240_000)}`;

    expect(parseManualCsv(wide, "EUR").errors).toMatchObject([
      { line: 1, problem: "too-many-columns" },
    ]);
  });
});
