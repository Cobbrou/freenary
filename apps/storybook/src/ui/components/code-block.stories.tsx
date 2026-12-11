import { CodeBlock } from "@freenary/ui/components/code-block";

import preview from "#.storybook/preview";

const compose = `services:
  web:
    image: ghcr.io/freenary/web:latest
    ports:
      - "3001:3001"
  server:
    image: ghcr.io/freenary/server:latest
    environment:
      BETTER_AUTH_SECRET: change-me`;

const meta = preview.meta({
  args: { code: compose, language: "yaml", title: "docker-compose.yml" },
  component: CodeBlock,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Code block",
});

export const Default = meta.story({});

export const LineNumbers = meta.story({ args: { lineNumbers: true } });

export const Wrapped = meta.story({ args: { maxHeight: 120, wrap: true } });

export const WithoutHeader = meta.story({ args: { hideHeader: true } });
