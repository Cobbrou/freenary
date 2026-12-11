import preview from "#.storybook/preview";
import { AuthHeader } from "@/pages/login/ui/auth-header";

const meta = preview.meta({
  args: {
    description: "Sign in to see where your money goes.",
    title: "Welcome back",
  },
  component: AuthHeader,
  title: "App/Pages/Login/Auth header",
});

export const Default = meta.story({});
