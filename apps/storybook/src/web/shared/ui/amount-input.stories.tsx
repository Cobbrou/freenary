import preview from "#.storybook/preview";
import { AmountInput } from "@/shared/ui/amount-input";

const meta = preview.meta({
  args: { "aria-label": "Monthly limit", currency: "EUR", defaultValue: "450" },
  component: AmountInput,
  title: "App/Shared/Amount input",
});

export const Euro = meta.story({});

export const Dollar = meta.story({ args: { currency: "USD" } });

export const Empty = meta.story({
  args: { defaultValue: undefined, placeholder: "0.00" },
});
