import preview from "#.storybook/preview";
import { GuideLink } from "@/features/instance-integration/ui/guide-link";

const meta = preview.meta({
  args: { children: "Read the Powens guide", href: "https://docs.powens.com" },
  component: GuideLink,
  title: "App/Features/Instance integration/Guide link",
});

export const Default = meta.story({});
