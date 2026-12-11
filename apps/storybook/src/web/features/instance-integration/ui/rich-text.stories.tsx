import preview from "#.storybook/preview";
import {
  code,
  link,
  messageParts,
  strong,
} from "@/features/instance-integration/lib/message-parts";
import { RichText } from "@/features/instance-integration/ui/rich-text";

const meta = preview.meta({
  args: {
    parts: messageParts(
      ({
        console,
        example,
        section,
      }: Record<"console" | "example" | "section", string>) =>
        `Open ${console}, find ${section} and copy the domain, such as ${example}.`,
      {
        console: link("the Powens console", "https://console.powens.com"),
        example: code("acme-sandbox"),
        section: strong("Client Applications"),
      }
    ),
  },
  component: RichText,
  decorators: [
    (Story) => (
      <p className="text-muted-foreground w-96 text-sm">
        <Story />
      </p>
    ),
  ],
  title: "App/Features/Instance integration/Rich text",
});

export const Mixed = meta.story({});
