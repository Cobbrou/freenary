import { MANUAL_CSV_PROBLEMS } from "@freenary/api/lib/manual-transaction";
import type { ManualCsvError } from "@freenary/api/lib/manual-transaction";
import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";

import { decodeCsv } from "../lib/decode-csv";
import { ImportCsvDialogView } from "./import-csv-dialog-view";

const lineErrors = z.object({
  errors: z.array(
    z.object({
      line: z.number(),
      problem: z.enum(MANUAL_CSV_PROBLEMS),
      value: z.string(),
    })
  ),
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

  return (
    <ImportCsvDialogView
      file={file}
      isUploading={upload.isPending}
      lineErrors={lineErrorsOf(upload.error)}
      onFileChange={(chosen) => {
        setFile(chosen);
        upload.reset();
      }}
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          setFile(null);
          upload.reset();
        }
      }}
      onSubmit={(chosen) => upload.mutate(chosen)}
      open={open}
    />
  );
};
