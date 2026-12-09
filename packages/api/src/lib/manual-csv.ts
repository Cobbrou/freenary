import { createHash } from "node:crypto";

import { MAX_SAFE_MINOR_UNITS } from "@freenary/db";
import { Temporal } from "temporal-polyfill";

import { toMinor } from "./money";
import { SPENDING_CATEGORIES } from "./taxonomy";
import type { SpendingCategory } from "./taxonomy";

export const MAX_MANUAL_CSV_LENGTH = 1_000_000;

export const MAX_MANUAL_CSV_ROWS = 5000;

export const MAX_MANUAL_TEXT_LENGTH = 200;

const MAX_REPORTED_ERRORS = 20;

const REQUIRED_COLUMNS = ["date", "amount", "description"] as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;

export interface ManualCsvRow {
  amountMinor: number;
  category: SpendingCategory | null;
  counterpartyName: string | null;
  date: string;
  description: string;
  providerTransactionId: string;
}

export interface ManualCsvError {
  line: number;
  message: string;
}

const delimiterOf = (text: string): string => {
  const [header = ""] = text.split(/\r?\n/u, 1);

  return header.split(";").length > header.split(",").length ? ";" : ",";
};

const csvRecords = (text: string, delimiter: string): string[][] => {
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let isQuoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (isQuoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        isQuoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      isQuoted = true;
    } else if (char === delimiter) {
      record.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }

      record.push(cell);
      records.push(record);
      record = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell !== "" || record.length > 0) {
    record.push(cell);
    records.push(record);
  }

  return records;
};

const isValidDate = (value: string): boolean => {
  if (!ISO_DATE.test(value)) {
    return false;
  }

  try {
    Temporal.PlainDate.from(value, { overflow: "reject" });

    return true;
  } catch {
    return false;
  }
};

const amountMinorOf = (value: string, currency: string): number => {
  const major = Number(value.replaceAll(/\s/gu, "").replace(",", "."));

  return value.trim() === "" || !Number.isFinite(major)
    ? Number.NaN
    : toMinor(major, currency);
};

const isSpendingCategory = (value: string): value is SpendingCategory =>
  SPENDING_CATEGORIES.some((category) => category === value);

const rowIdOf = (
  row: Omit<ManualCsvRow, "providerTransactionId">,
  occurrence: number
) =>
  `csv-${createHash("sha256")
    .update(
      JSON.stringify([
        row.date,
        row.amountMinor,
        row.description,
        row.counterpartyName,
        occurrence,
      ])
    )
    .digest("hex")}`;

const readRecord = (cellOf: (name: string) => string, currency: string) => {
  const date = cellOf("date");
  const amountMinor = amountMinorOf(cellOf("amount"), currency);
  const description = cellOf("description");
  const counterpartyName = cellOf("counterparty") || null;
  const category = cellOf("category");
  const problems = [
    isValidDate(date) ? null : "date must be YYYY-MM-DD",
    Number.isFinite(amountMinor) &&
    amountMinor !== 0 &&
    Math.abs(amountMinor) <= MAX_SAFE_MINOR_UNITS
      ? null
      : "amount must be a number other than 0, such as -12.50",
    description === "" ? "description is empty" : null,
    description.length > MAX_MANUAL_TEXT_LENGTH ||
    (counterpartyName?.length ?? 0) > MAX_MANUAL_TEXT_LENGTH
      ? `description and counterparty hold ${MAX_MANUAL_TEXT_LENGTH} characters at most`
      : null,
    category === "" || isSpendingCategory(category)
      ? null
      : `unknown category "${category}"`,
  ].filter((problem) => problem !== null);

  return {
    problems,
    row: {
      amountMinor,
      category: isSpendingCategory(category) ? category : null,
      counterpartyName,
      date,
      description,
    },
  };
};

export const parseManualCsv = (
  input: string,
  currency: string
): { errors: ManualCsvError[]; rows: ManualCsvRow[] } => {
  const text = input.replace(/^﻿/u, "");
  const [header, ...records] = csvRecords(text, delimiterOf(text));
  const columns = (header ?? []).map((name) => name.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));

  if (missing.length > 0) {
    return {
      errors: [{ line: 1, message: `Missing columns: ${missing.join(", ")}` }],
      rows: [],
    };
  }

  const errors: ManualCsvError[] = [];
  const rows: ManualCsvRow[] = [];
  const occurrences = new Map<string, number>();

  for (const [index, record] of records.entries()) {
    const line = index + 2;
    const cellOf = (name: string) =>
      (record[columns.indexOf(name)] ?? "").trim();

    if (record.every((cell) => cell.trim() === "")) {
      continue;
    }

    const { problems, row } = readRecord(cellOf, currency);

    if (problems.length > 0) {
      errors.push({ line, message: problems.join("; ") });

      continue;
    }

    const key = JSON.stringify([
      row.date,
      row.amountMinor,
      row.description,
      row.counterpartyName,
    ]);

    const occurrence = occurrences.get(key) ?? 0;

    occurrences.set(key, occurrence + 1);
    rows.push({ ...row, providerTransactionId: rowIdOf(row, occurrence) });
  }

  if (rows.length + errors.length > MAX_MANUAL_CSV_ROWS) {
    return {
      errors: [
        {
          line: 1,
          message: `A file holds ${MAX_MANUAL_CSV_ROWS} transactions at most`,
        },
      ],
      rows: [],
    };
  }

  return { errors: errors.slice(0, MAX_REPORTED_ERRORS), rows };
};
