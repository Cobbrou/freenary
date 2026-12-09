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

const CSV_EXAMPLE =
  "date,amount,description,counterparty,category\n2026-12-01,-12.50,Bread,Bakery,groceries";

const lineErrors = z.object({
  errors: z.array(z.object({ line: z.number(), message: z.string() })),
});

const lineErrorsOf = (error: Error) => {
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
        csv: await chosen.text(),
      }),
    onError: (error) => {
      if (lineErrorsOf(error).length === 0) {
        toast.error(m.manual_csv_error());
      }
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: ({ imported, skipped }) => {
      toast.success(m.manual_csv_done({ imported, skipped }));
      setOpen(false);
    },
  });

  const errors = upload.error ? lineErrorsOf(upload.error) : [];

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

            if (file) {
              upload.mutate(file);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.manual_csv_import()}</DialogTitle>
            <DialogDescription>{m.manual_csv_description()}</DialogDescription>
          </DialogHeader>
          <pre className="bg-muted overflow-x-auto rounded-md p-2 text-xs">
            {CSV_EXAMPLE}
          </pre>
          <Field data-invalid={errors.length > 0}>
            <FieldLabel htmlFor={fileId}>{m.manual_csv_file()}</FieldLabel>
            <Input
              accept=".csv,text/csv"
              id={fileId}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                upload.reset();
              }}
              type="file"
            />
            {errors.length > 0 ? (
              <FieldError
                errors={errors.map((error) => ({
                  message: m.manual_csv_line_error({
                    line: error.line,
                    message: error.message,
                  }),
                }))}
              />
            ) : null}
          </Field>
          <DialogFooter>
            <Button
              disabled={file === null}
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
