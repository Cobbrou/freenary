import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { AccountRenameView } from "@/pages/settings/ui/account-rename-view";

const [checking] = overview.accounts;

const meta = preview.meta({
  args: { account: checking, isRenaming: false, onRename: fn() },
  component: AccountRenameView,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Account rename",
});

export const BankName = meta.story({});

export const CustomName = meta.story({
  args: {
    account: checking && {
      ...checking,
      customName: "Everyday",
      name: "Everyday",
    },
  },
});

export const Editing = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox");

    await userEvent.clear(input);
    await userEvent.type(input, "Joint bills");
  },
});

export const Renaming = meta.story({ args: { isRenaming: true } });
