import {
  MANUAL_CSV_PROBLEMS,
  MAX_MANUAL_CSV_LENGTH,
} from "@freenary/api/lib/manual-transaction";
import type {
  ManualCsvError,
  ManualCsvProblem,
} from "@freenary/api/lib/manual-transaction";
import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";

import { decodeCsv } from "../lib/decode-csv";

const CSV_EXAMPLE =
  "date,amount,description,counterparty,category\n2026-12-01,-12.50,Bread,Bakery,groceries";

const lineErrors = z.object({
  errors: z.array(
    z.object({
      line: z.number(),
      problem: z.enum(MANUAL_CSV_PROBLEMS),
      value: z.string(),
    })
  ),
});

const PROBLEM_MESSAGES = {
  "bad-amount": m.manual_csv_problem_amount,
  "bad-date": m.manual_csv_problem_date,
  "bad-quote": m.manual_csv_problem_quote,
  "cell-count": m.manual_csv_problem_cells,
  "missing-columns": m.manual_csv_problem_missing_columns,
  "no-description": m.manual_csv_problem_description,
  "no-rows": m.manual_csv_problem_no_rows,
  "text-too-long": m.manual_csv_problem_text,
  "too-many-columns": m.manual_csv_problem_columns,
  "too-many-rows": m.manual_csv_problem_rows,
  "total-too-large": m.manual_csv_problem_total,
  "unknown-category": m.manual_csv_problem_category,
} satisfies Record<ManualCsvProblem, (inputs: { value: string }) => string>;

const lineMessage = ({ line, problem, value }: ManualCsvError): string =>
  m.manual_csv_line_error({
    line,
    message: PROBLEM_MESSAGES[problem]({ value }),
  });

const REFUSAL_MESSAGES = new Map([
  ["BAD_REQUEST", m.manual_csv_error],
  ["NOT_FOUND", m.manual_csv_account_gone],
  ["PRECONDITION_FAILED", m.manual_transaction_owes_nothing],
  ["TOO_MANY_REQUESTS", m.manual_csv_rate_limited],
  ["UNPROCESSABLE_CONTENT", m.manual_csv_balance_too_large],
]);

const refusalOf = (error: Error): string => {
  const code = error instanceof ORPCError ? error.code : null;
  const message = code === null ? undefined : REFUSAL_MESSAGES.get(code);

  return (message ?? m.manual_csv_failed)();
};

const lineErrorsOf = (error: Error | null): ManualCsvError[] => {
  if (!(error instanceof ORPCError && error.code === "BAD_REQUEST")) {
    return [];
  }

  const parsed = lineErrors.safeParse(error.data);

  return parsed.success ? parsed.data.errors : [];
};

export const ImportCsvDialog = ({ accountId }: { accountId: string }) => {
  const queryClient = useQueryClient();
  const fileId = useId();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const upload = useMutation({
    mutationFn: async (chosen: File) =>
      client.portfolio.importManualTransactions({
        accountId,
        csv: decodeCsv(await chosen.arrayBuffer()),
      }),
    onError: (error) => {
      toast.error(refusalOf(error));
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: ({ imported, skipped }) => {
      toast.success(
        skipped === 0
          ? m.manual_csv_done({ imported })
          : m.manual_csv_done_skipped({ imported, skipped })
      );

      setOpen(false);
    },
  });

  const isTooLarge = file !== null && file.size > MAX_MANUAL_CSV_LENGTH;
  const messages = isTooLarge
    ? [m.manual_csv_too_large()]
    : lineErrorsOf(upload.error).map(lineMessage);

  const isInvalid = messages.length > 0;

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setFile(null);
          upload.reset();
        }
      }}
      open={open}
    >
      <DialogTrigger
        render={
          <Button size="compact" type="button" variant="tertiary">
            {m.manual_csv_import()}
          </Button>
        }
      />
      <DialogContent size="sm">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();

            if (file && !isTooLarge) {
              upload.mutate(file);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.manual_csv_import()}</DialogTitle>
            <DialogDescription>{m.manual_csv_description()}</DialogDescription>
          </DialogHeader>
          <pre className="bg-muted rounded-md p-2 text-xs break-words whitespace-pre-wrap">
            {CSV_EXAMPLE}
          </pre>
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={fileId}>{m.manual_csv_file()}</FieldLabel>
            <Input
              accept=".csv,text/csv"
              aria-invalid={isInvalid}
              id={fileId}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                upload.reset();
              }}
              type="file"
            />
            {isInvalid ? (
              <FieldError errors={messages.map((message) => ({ message }))} />
            ) : null}
          </Field>
          <DialogFooter>
            <Button
              disabled={file === null || isTooLarge}
              loading={upload.isPending}
              type="submit"
            >
              {m.manual_csv_submit()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
