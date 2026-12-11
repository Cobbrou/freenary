import { Button } from "@freenary/ui/components/button";

import preview from "#.storybook/preview";
import {
  BankLinkingCheckFailed,
  BankLinkingUnavailable,
} from "@/features/bank-connection/ui/bank-linking-notice";

const meta = preview.meta({
  component: BankLinkingUnavailable,
  title: "App/Features/Bank connection/Bank linking notice",
});

export const Unavailable = meta.story({});

export const UnavailableWithAction = meta.story({
  args: {
    children: <Button variant="secondary">Add an account by hand</Button>,
  },
});

export const CheckFailed = meta.story({
  render: () => <BankLinkingCheckFailed />,
});
