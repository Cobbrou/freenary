import { createHash } from "node:crypto";

import { MAX_SAFE_MINOR_UNITS } from "@freenary/db";

import {
  manualDateInput,
  MAX_MANUAL_CSV_ROWS,
  MAX_MANUAL_TEXT_LENGTH,
} from "./manual-transaction";
import type { ManualCsvError, ManualCsvProblem } from "./manual-transaction";
import { minorUnitDigits } from "./money";
import { SPENDING_CATEGORIES } from "./taxonomy";
import type { SpendingCategory } from "./taxonomy";

const MAX_COLUMNS = 50;

const MAX_REPORTED_ERRORS = 20;

const REQUIRED_COLUMNS = ["date", "amount", "description"] as const;

const HEADER_LINE = 1;

export interface ManualCsvRow {
  amountMinor: number;
  category: SpendingCategory | null;
  counterpartyName: string | null;
  date: string;
  description: string;
  providerTransactionId: string;
}

interface CsvRecord {
  cells: string[];
  hasBadQuote: boolean;
  line: number;
}

const delimiterOf = (text: string): string => {
  const [header = ""] = text.split("\n", 1);

  return header.split(";").length > header.split(",").length ? ";" : ",";
};

const csvRecords = function* csvRecords(
  text: string,
  delimiter: string
): Generator<CsvRecord, undefined> {
  let state: "bare" | "closed" | "quoted" = "bare";
  let cell = "";
  let line = HEADER_LINE;
  let record: CsvRecord = { cells: [], hasBadQuote: false, line };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] ?? "";

    if (char === "\n") {
      line += 1;
    }

    if (state === "quoted") {
      if (char !== '"') {
        cell += char;
      } else if (text[index + 1] === '"') {
        cell += char;
        index += 1;
      } else {
        state = "closed";
      }
    } else if (char === '"' && state === "bare" && cell === "") {
      state = "quoted";
    } else if (char === delimiter || char === "\n") {
      record.cells.push(cell);
      cell = "";
      state = "bare";

      if (char === "\n") {
        yield record;
        record = { cells: [], hasBadQuote: false, line };
      }
    } else {
      record.hasBadQuote ||= state === "closed" && char !== " ";
      cell += char;
    }
  }

  if (cell !== "" || record.cells.length > 0 || state !== "bare") {
    record.cells.push(cell);
    record.hasBadQuote ||= state === "quoted";
    yield record;
  }
};

const amountPatternOf = (currency: string): RegExp => {
  const digits = minorUnitDigits(currency);

  return digits === 0
    ? /^[+-]?\d+$/u
    : new RegExp(`^[+-]?\\d+(?:[.,]\\d{1,${digits}})?$`, "u");
};

const minorOf = (amount: string, currency: string): number => {
  const [whole = "", decimals = ""] = amount.split(/[.,]/u);

  return Number(`${whole}${decimals.padEnd(minorUnitDigits(currency), "0")}`);
};

const isSpendingCategory = (value: string): value is SpendingCategory =>
  SPENDING_CATEGORIES.some((category) => category === value);

const rowIdOf = (rowKey: string, occurrence: number) =>
  `csv-${createHash("sha256")
    .update(JSON.stringify([rowKey, occurrence]))
    .digest("hex")}`;

const headerErrorOf = (
  columns: readonly string[]
): Pick<ManualCsvError, "problem" | "value"> | null => {
  if (columns.length > MAX_COLUMNS) {
    return { problem: "too-many-columns", value: String(MAX_COLUMNS) };
  }

  const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));

  return missing.length > 0
    ? { problem: "missing-columns", value: missing.join(", ") }
    : null;
};

const rowReader = (columns: readonly string[], currency: string) => {
  const amountPattern = amountPatternOf(currency);
  const cellReader = (name: string) => {
    const position = columns.indexOf(name);

    return (cells: readonly string[]) => (cells[position] ?? "").trim();
  };

  const amountOf = cellReader("amount");
  const categoryOf = cellReader("category");
  const counterpartyOf = cellReader("counterparty");
  const dateOf = cellReader("date");
  const descriptionOf = cellReader("description");

  const readCells = (cells: readonly string[]) => {
    const amount = amountOf(cells);

    return {
      amountMinor: amountPattern.test(amount) ? minorOf(amount, currency) : 0,
      category: categoryOf(cells).toLowerCase(),
      counterpartyName: counterpartyOf(cells) || null,
      date: dateOf(cells),
      description: descriptionOf(cells),
    };
  };

  return ({ cells, hasBadQuote }: CsvRecord) => {
    const { category, ...row } = readCells(cells);
    const shownCategory = category.slice(0, MAX_MANUAL_TEXT_LENGTH);
    const isWhole = !hasBadQuote && cells.length === columns.length;
    const brokenShape: ManualCsvProblem = hasBadQuote
      ? "bad-quote"
      : "cell-count";

    const cellProblems: readonly (ManualCsvProblem | null)[] = [
      manualDateInput.safeParse(row.date).success ? null : "bad-date",
      row.amountMinor !== 0 && Math.abs(row.amountMinor) <= MAX_SAFE_MINOR_UNITS
        ? null
        : "bad-amount",
      row.description === "" ? "no-description" : null,
      row.description.length > MAX_MANUAL_TEXT_LENGTH ||
      (row.counterpartyName?.length ?? 0) > MAX_MANUAL_TEXT_LENGTH
        ? "text-too-long"
        : null,
      category === "" || isSpendingCategory(category)
        ? null
        : "unknown-category",
    ];

    return {
      problems: (isWhole ? cellProblems : [brokenShape]).flatMap((problem) =>
        problem === null
          ? []
          : [
              {
                problem,
                value: problem === "unknown-category" ? shownCategory : "",
              },
            ]
      ),
      row: {
        ...row,
        category: isSpendingCategory(category) ? category : null,
      },
    };
  };
};

const refused = (
  line: number,
  problem: ManualCsvProblem,
  value = ""
): { errors: ManualCsvError[]; rows: ManualCsvRow[] } => ({
  errors: [{ line, problem, value }],
  rows: [],
});

export const parseManualCsv = (
  input: string,
  currency: string
): { errors: ManualCsvError[]; rows: ManualCsvRow[] } => {
  const text = input.replace(/^\uFEFF/u, "").replaceAll(/\r\n?/gu, "\n");
  const records = csvRecords(text, delimiterOf(text));
  const header = records.next().value;
  const columns = (header?.cells ?? []).map((name) =>
    name.trim().toLowerCase()
  );

  const headerError = headerErrorOf(columns);

  if (headerError) {
    return refused(HEADER_LINE, headerError.problem, headerError.value);
  }

  const readRow = rowReader(columns, currency);
  const errors: ManualCsvError[] = [];
  const rows: ManualCsvRow[] = [];
  const occurrences = new Map<string, number>();
  let recordCount = 0;
  let totalMinor = 0;

  for (const record of records) {
    const { line } = record;

    if (record.cells.every((cell) => cell.trim() === "")) {
      continue;
    }

    recordCount += 1;

    if (recordCount > MAX_MANUAL_CSV_ROWS) {
      return refused(line, "too-many-rows", String(MAX_MANUAL_CSV_ROWS));
    }

    const { problems, row } = readRow(record);

    if (problems.length > 0) {
      errors.push(...problems.map((problem) => ({ ...problem, line })));
    } else {
      totalMinor += row.amountMinor;

      if (Math.abs(totalMinor) > MAX_SAFE_MINOR_UNITS) {
        return refused(line, "total-too-large");
      }

      const key = JSON.stringify([
        row.date,
        row.amountMinor,
        row.description,
        row.counterpartyName,
      ]);

      const occurrence = occurrences.get(key) ?? 0;

      occurrences.set(key, occurrence + 1);
      rows.push({ ...row, providerTransactionId: rowIdOf(key, occurrence) });
    }

    if (errors.length >= MAX_REPORTED_ERRORS) {
      break;
    }
  }

  return errors.length === 0 && rows.length === 0
    ? refused(HEADER_LINE, "no-rows")
    : { errors: errors.slice(0, MAX_REPORTED_ERRORS), rows };
};
