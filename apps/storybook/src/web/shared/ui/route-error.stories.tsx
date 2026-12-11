import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { RouteError } from "@/shared/ui/route-error";

const meta = preview.meta({
  args: { error: new Error("The server didn't answer"), reset: fn() },
  component: RouteError,
  title: "App/Shared/Route error",
});

export const Default = meta.story({});
