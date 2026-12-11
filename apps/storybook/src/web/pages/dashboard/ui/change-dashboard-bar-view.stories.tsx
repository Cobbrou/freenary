import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ChangeDashboardBarView } from "@/pages/dashboard/ui/change-dashboard-bar-view";

const meta = preview.meta({
  args: {
    chatId: null,
    errorMessage: null,
    isUnavailable: false,
    onRequestChange: fn(),
    reply: "",
    working: false,
  },
  component: ChangeDashboardBarView,
  decorators: [
    (Story) => (
      <div className="flex h-80 w-160 flex-col justify-end">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Dashboard/Change dashboard bar",
});

export const Ready = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "Add my savings goals");
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onRequestChange).toHaveBeenCalledWith(
      "Add my savings goals"
    );
  },
});

export const Working = meta.story({ args: { working: true } });

export const Replied = meta.story({
  args: {
    chatId: "chat",
    reply: "I added a goals widget under your net worth, sorted by deadline.",
  },
});

export const Failed = meta.story({
  args: { errorMessage: "MODEL_UNAVAILABLE" },
});

export const Unavailable = meta.story({ args: { isUnavailable: true } });
