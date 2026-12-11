import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  boursorama,
  institutions,
} from "#src/web/features/bank-connection/fixtures";
import { BankConnectionPanelView } from "@/features/bank-connection/ui/bank-connection-panel-view";
import { ConnectBankDialogView } from "@/pages/settings/ui/connect-bank-dialog-view";

const meta = preview.meta({
  args: {
    children: (
      <BankConnectionPanelView
        banks={institutions}
        connecting={null}
        connections={[boursorama]}
        disconnectingId={null}
        isBanksError={false}
        isBanksPending={false}
        isConnectionsMissing={false}
        isConnectionsPending={false}
        onConnect={fn()}
        onDisconnect={fn()}
        onReconnect={fn()}
        taxCountries={["FR"]}
      />
    ),
  },
  component: ConnectBankDialogView,
  title: "App/Pages/Settings/Connect bank dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /connect a bank/iu })
    );
  },
});
