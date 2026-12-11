import { MAX_MANUAL_CSV_LENGTH } from "@freenary/api/lib/manual-transaction";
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
import { useId } from "react";

import { m } from "@/paraglide/messages.js";

const CSV_EXAMPLE =
  "date,amount,description,counterparty,category\n2026-12-01,-12.50,Bread,Bakery,groceries";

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

interface ImportCsvDialogViewProps {
  file: File | null;
  isUploading: boolean;
  lineErrors: readonly ManualCsvError[];
  onFileChange: (file: File | null) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: (file: File) => void;
  open: boolean;
}

export const ImportCsvDialogView = ({
  file,
  isUploading,
  lineErrors,
  onFileChange,
  onOpenChange,
  onSubmit,
  open,
}: ImportCsvDialogViewProps) => {
  const fileId = useId();
  const isTooLarge = file !== null && file.size > MAX_MANUAL_CSV_LENGTH;
  const messages = isTooLarge
    ? [m.manual_csv_too_large()]
    : lineErrors.map(lineMessage);

  const isInvalid = messages.length > 0;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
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
              onSubmit(file);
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
              onChange={(event) =>
                onFileChange(event.target.files?.[0] ?? null)
              }
              type="file"
            />
            {isInvalid ? (
              <FieldError errors={messages.map((message) => ({ message }))} />
            ) : null}
          </Field>
          <DialogFooter>
            <Button
              disabled={file === null || isTooLarge}
              loading={isUploading}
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
