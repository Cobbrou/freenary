import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CashFlowSheet } from "@/pages/budget/ui/cash-flow-sheet";

import { cashFlow } from "../fixtures";

const meta = preview.meta({
  args: { cashFlow: { ...cashFlow, currency: "EUR" }, onSelect: fn() },
  component: CashFlowSheet,
  title: "App/Pages/Budget/Cash flow sheet",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
