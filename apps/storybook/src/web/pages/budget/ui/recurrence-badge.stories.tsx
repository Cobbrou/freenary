import preview from "#.storybook/preview";
import { ConfidenceBadge } from "@/pages/budget/ui/recurrence-badge";

const meta = preview.meta({
  args: { confidence: "confirmed" },
  component: ConfidenceBadge,
  title: "App/Pages/Budget/Confidence badge",
});

export const Confirmed = meta.story({});

export const Likely = meta.story({ args: { confidence: "likely" } });

export const Pattern = meta.story({ args: { confidence: "pattern" } });
