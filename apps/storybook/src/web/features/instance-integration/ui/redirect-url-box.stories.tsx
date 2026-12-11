import preview from "#.storybook/preview";
import {
  messageParts,
  strong,
} from "@/features/instance-integration/lib/message-parts";
import { RedirectUrlBox } from "@/features/instance-integration/ui/redirect-url-box";

const meta = preview.meta({
  args: {
    help: messageParts(
      ({ section }: Record<"section", string>) =>
        `Paste it under ${section} in the Powens console.`,
      { section: strong("Client Applications") }
    ),
    provider: "powens",
  },
  component: RedirectUrlBox,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Redirect URL box",
});

export const Powens = meta.story({});

export const WithoutHelp = meta.story({
  args: { help: null, provider: "enable-banking" },
});
