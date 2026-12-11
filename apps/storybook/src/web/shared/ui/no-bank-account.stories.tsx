import preview from "#.storybook/preview";
import { NoBankAccount } from "@/shared/ui/no-bank-account";

const meta = preview.meta({
  args: {
    actionLabel: "Connect a bank",
    description: "Connect a bank or add an account by hand to see your budget.",
    title: "No accounts yet",
  },
  component: NoBankAccount,
  title: "App/Shared/No bank account",
});

export const Default = meta.story({});
