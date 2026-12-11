import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ClaimStep } from "@/pages/setup/ui/claim-step";

const meta = preview.meta({
  args: { error: null, isClaiming: false, onClaim: fn(), tokenRequired: true },
  component: ClaimStep,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Setup/Claim step",
});

export const TokenRequired = meta.story({});

export const OpenInstance = meta.story({ args: { tokenRequired: false } });

export const Claiming = meta.story({ args: { isClaiming: true } });

export const WrongToken = meta.story({
  args: { error: "That setup token does not match." },
});
