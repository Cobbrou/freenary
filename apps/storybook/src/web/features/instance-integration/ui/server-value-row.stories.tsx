import preview from "#.storybook/preview";
import { ServerValueRow } from "@/features/instance-integration/ui/server-value-row";

const meta = preview.meta({
  args: {
    descriptor: {
      key: "SMTP_HOST",
      kind: "text",
      present: true,
      required: true,
      source: "environment",
      suggestion: null,
      value: "smtp.example.com",
    },
    showsSource: true,
  },
  component: ServerValueRow,
  decorators: [
    (Story) => (
      <dl className="w-96">
        <Story />
      </dl>
    ),
  ],
  title: "App/Features/Instance integration/Server value row",
});

export const SetByTheServer = meta.story({});

export const Secret = meta.story({
  args: {
    descriptor: {
      key: "SMTP_PASSWORD",
      kind: "secret",
      present: true,
      required: false,
      source: "environment",
      suggestion: null,
      value: null,
    },
  },
});

export const WithoutSource = meta.story({ args: { showsSource: false } });
