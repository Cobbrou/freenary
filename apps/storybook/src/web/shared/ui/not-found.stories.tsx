import preview from "#.storybook/preview";
import { NotFound } from "@/shared/ui/not-found";

const meta = preview.meta({
  component: NotFound,
  parameters: { layout: "fullscreen", path: "/missing-page" },
  title: "App/Shared/Not found",
});

export const Default = meta.story({});
