import { describe, expect, it } from "bun:test";

import { parseManualCsv } from "./manual-csv";

describe("parseManualCsv", () => {
  it("reads comma and semicolon files, quotes and decimal commas", () => {
    const comma = parseManualCsv(
      'date,amount,description,counterparty,category\n2026-12-01,-12.50,"Bread, butter",Bakery,groceries\r\n2026-12-02,1500,Salary,,\n',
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
    expect(bad.errors.map((error) => error.line)).toEqual([2, 3, 4]);
    expect(bad.errors[2]?.message).toContain('unknown category "snacks"');
    expect(parseManualCsv("date,amount\n", "EUR").errors).toEqual([
      { line: 1, message: "Missing columns: description" },
    ]);
  });
});
