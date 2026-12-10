import { z } from "zod";

export const MAX_MANUAL_TEXT_LENGTH = 200;

export const MIN_MANUAL_DATE = "1970-01-01";

export const MAX_MANUAL_DATE = "2099-12-31";

export const manualDateInput = z.iso
  .date()
  .refine(
    (day) => day >= MIN_MANUAL_DATE && day <= MAX_MANUAL_DATE,
    `A day between ${MIN_MANUAL_DATE} and ${MAX_MANUAL_DATE}`
  );

export const MAX_MANUAL_CSV_LENGTH = 1_000_000;

export const MAX_MANUAL_CSV_ROWS = 5000;

export const MANUAL_CSV_PROBLEMS = [
  "bad-amount",
  "bad-date",
  "bad-quote",
  "cell-count",
  "missing-columns",
  "no-description",
  "no-rows",
  "text-too-long",
  "too-many-columns",
  "too-many-rows",
  "total-too-large",
  "unknown-category",
] as const;

export type ManualCsvProblem = (typeof MANUAL_CSV_PROBLEMS)[number];

export interface ManualCsvError {
  line: number;
  problem: ManualCsvProblem;
  value: string;
}
