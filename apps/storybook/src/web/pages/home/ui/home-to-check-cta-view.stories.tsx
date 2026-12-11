import preview from "#.storybook/preview";
import { HomeToCheckCtaView } from "@/pages/home/ui/home-to-check-cta-view";

const meta = preview.meta({
  args: { count: 3 },
  component: HomeToCheckCtaView,
  title: "App/Pages/Home/To check call to action",
});

export const Several = meta.story({});

export const One = meta.story({ args: { count: 1 } });

export const NothingToCheck = meta.story({ args: { count: 0 } });
