import preview from "#.storybook/preview";
import { AuthBrandPanel } from "@/pages/login/ui/auth-brand-panel";

const meta = preview.meta({
  component: AuthBrandPanel,
  decorators: [
    (Story) => (
      <div className="grid size-160">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Login/Auth brand panel",
});

export const Default = meta.story({});
