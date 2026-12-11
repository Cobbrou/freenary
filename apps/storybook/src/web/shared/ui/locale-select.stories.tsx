import preview from "#.storybook/preview";
import { LocaleSelect } from "@/shared/ui/locale-select";

const meta = preview.meta({
  component: LocaleSelect,
  title: "App/Shared/Locale select",
});

export const Default = meta.story({});
