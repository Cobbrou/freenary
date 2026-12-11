import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ProfilePaneView } from "@/pages/settings/ui/profile-pane-view";

const meta = preview.meta({
  args: {
    isSaving: false,
    name: { firstName: "Camille", lastName: "Martin" },
    onSave: fn(),
  },
  component: ProfilePaneView,
  title: "App/Pages/Settings/Profile pane",
});

export const Name = meta.story({});

export const Edited = meta.story({
  play: async ({ canvas, userEvent }) => {
    const [firstName] = canvas.getAllByRole("textbox");

    if (firstName) {
      await userEvent.clear(firstName);
      await userEvent.type(firstName, "Camille-Rose");
    }
  },
});

export const MissingName = meta.story({
  play: async ({ canvas, userEvent }) => {
    const [firstName] = canvas.getAllByRole("textbox");

    if (firstName) {
      await userEvent.clear(firstName);
      await userEvent.click(canvas.getByRole("button", { name: /save/iu }));
    }
  },
});

export const Saving = meta.story({ args: { isSaving: true } });

export const Loading = meta.story({ args: { name: undefined } });
