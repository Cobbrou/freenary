import preview from "#.storybook/preview";
import { ThemeSwitcher } from "@/shared/ui/theme-switcher";

const meta = preview.meta({
  component: ThemeSwitcher,
  title: "App/Shared/Theme switcher",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
