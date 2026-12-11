import preview from "#.storybook/preview";
import { ThemeSelect } from "@/shared/ui/theme-select";

const meta = preview.meta({
  component: ThemeSelect,
  title: "App/Shared/Theme select",
});

export const Default = meta.story({});
