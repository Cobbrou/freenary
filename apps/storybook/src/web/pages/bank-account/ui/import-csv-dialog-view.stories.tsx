import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ImportCsvDialogView } from "@/pages/bank-account/ui/import-csv-dialog-view";

const Dialog = ({
  file,
  isUploading,
  lineErrors,
  onSubmit,
}: Pick<
  Parameters<typeof ImportCsvDialogView>[0],
  "file" | "isUploading" | "lineErrors" | "onSubmit"
>) => {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(file);

  return (
    <ImportCsvDialogView
      file={chosen}
      isUploading={isUploading}
      lineErrors={lineErrors}
      onFileChange={setChosen}
      onOpenChange={setOpen}
      onSubmit={onSubmit}
      open={open}
    />
  );
};

const statement = new File(["date,amount,description\n"], "statement.csv", {
  type: "text/csv",
});

const meta = preview.meta({
  args: {
    file: null,
    isUploading: false,
    lineErrors: [],
    onSubmit: fn(),
  },
  component: Dialog,
  title: "App/Pages/Bank account/Import CSV dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /import a csv/iu })
    );
  },
});

export const Uploading = meta.story({
  args: { file: statement, isUploading: true },
  play: Open.input.play,
});

export const LineErrors = meta.story({
  args: {
    file: statement,
    lineErrors: [
      { line: 2, problem: "bad-date", value: "31/12/2026" },
      { line: 5, problem: "bad-amount", value: "twelve" },
    ],
  },
  play: Open.input.play,
});
