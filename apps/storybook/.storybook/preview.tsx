import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { definePreview } from "@storybook/react-vite";

import { StoryProviders, loadStoryRouter } from "./story-providers";

import "@/app/styles/index.css";

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  decorators: [
    (Story, { globals, loaded }) => (
      <StoryProviders
        locale={globals.locale}
        router={loaded.router}
        theme={globals.theme}
      >
        <Story />
      </StoryProviders>
    ),
  ],
  globalTypes: {
    locale: {
      description: "Interface language",
      toolbar: {
        dynamicTitle: true,
        icon: "globe",
        items: [
          { title: "English", value: "en" },
          { title: "Français", value: "fr" },
        ],
      },
    },
    theme: {
      description: "Colour theme",
      toolbar: {
        dynamicTitle: true,
        icon: "mirror",
        items: [
          { title: "Light", value: "light" },
          { title: "Dark", value: "dark" },
        ],
      },
    },
  },
  initialGlobals: { locale: "en", theme: "light" },
  loaders: [
    async ({ parameters }) => ({
      router: await loadStoryRouter(parameters),
    }),
  ],
  parameters: {
    a11y: { test: "todo" },
    controls: { expanded: true },
    layout: "centered",
  },
  tags: ["autodocs"],
});
