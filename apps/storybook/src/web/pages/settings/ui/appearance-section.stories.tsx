import preview from "#.storybook/preview";
import {
  AppearanceLocaleSection,
  AppearanceThemeSection,
} from "@/pages/settings/ui/appearance-section";

const Appearance = () => (
  <div className="flex w-144 flex-col gap-6">
    <AppearanceThemeSection />
    <AppearanceLocaleSection />
  </div>
);

const meta = preview.meta({
  component: Appearance,
  title: "App/Pages/Settings/Appearance section",
});

export const Default = meta.story({});
