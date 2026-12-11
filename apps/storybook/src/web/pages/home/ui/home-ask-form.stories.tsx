import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { HomeAskForm } from "@/pages/home/ui/home-ask-form";

const meta = preview.meta({
  args: { isStarting: false, onAsk: fn() },
  component: HomeAskForm,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Home ask form",
});

export const Idle = meta.story({});

export const Starting = meta.story({ args: { isStarting: true } });

export const Typed = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("textbox"),
      "How much did I spend on restaurants?"
    );
  },
});
