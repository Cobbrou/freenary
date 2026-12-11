import preview from "#.storybook/preview";
import { ConnectingBank } from "@/pages/callback/ui/bank-connection-callback";

const meta = preview.meta({
  component: ConnectingBank,
  title: "App/Pages/Callback/Connecting bank",
});

export const Connecting = meta.story({});
