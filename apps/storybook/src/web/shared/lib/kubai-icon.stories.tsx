import { Button } from "@freenary/ui/components/button";
import { PiggyBankIcon, WalletIcon } from "kubai-icons-react/line";

import preview from "#.storybook/preview";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";
import { HostAnimatedKubaiIcon, kubaiIcon } from "@/shared/lib/kubai-icon";

const Wallet = kubaiIcon(WalletIcon, CHART_COLOR_VARS.green);

const meta = preview.meta({
  args: { icon: PiggyBankIcon, size: 24 },
  component: HostAnimatedKubaiIcon,
  title: "App/Shared/Kubai icon",
});

export const Standalone = meta.story({});

export const InsideAButton = meta.story({
  render: () => (
    <Button leadingIcon={Wallet} variant="tertiary">
      Accounts
    </Button>
  ),
});

export const Hovered = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole("button", { name: "Accounts" }));
  },
  render: () => (
    <Button leadingIcon={Wallet} variant="tertiary">
      Accounts
    </Button>
  ),
});
