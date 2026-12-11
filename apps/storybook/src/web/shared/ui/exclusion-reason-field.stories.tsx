import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ExclusionReasonField } from "@/shared/ui/exclusion-reason-field";

const meta = preview.meta({
  args: { onSave: fn(), reason: null },
  component: ExclusionReasonField,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Shared/Exclusion reason field",
});

export const Empty = meta.story({});

export const WithReason = meta.story({
  args: { reason: "Reimbursed by my employer" },
});

export const Disabled = meta.story({
  args: { disabled: true, reason: "Transfer between my accounts" },
});

export const Editing = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "Gift for Léa");
  },
});
