import preview from "#.storybook/preview";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";

const meta = preview.meta({
  component: LocaleSwitcher,
  title: "App/Shared/Locale switcher",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
