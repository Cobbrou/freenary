import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SetupField } from "@/features/instance-integration/ui/setup-field";

type Descriptor = ComponentProps<typeof SetupField>["descriptor"];

const ControlledSetupField = ({
  descriptor,
  error,
  onChange,
}: {
  descriptor: Descriptor;
  error: string | null;
  onChange: (key: string, value: string) => void;
}) => {
  const [value, setValue] = useState<string | undefined>(
    descriptor.value ?? undefined
  );

  return (
    <SetupField
      descriptor={descriptor}
      error={error}
      onChange={(key, next) => {
        setValue(next);
        onChange(key, next);
      }}
      value={value}
    />
  );
};

const field = (
  overrides: Partial<Descriptor> & Pick<Descriptor, "key" | "kind">
): Descriptor => ({
  present: false,
  required: true,
  source: "unset",
  suggestion: null,
  value: null,
  ...overrides,
});

const meta = preview.meta({
  args: {
    descriptor: field({ key: "POWENS_DOMAIN", kind: "text" }),
    error: null,
    onChange: fn(),
  },
  component: ControlledSetupField,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Setup field",
});

export const Text = meta.story({});

export const Secret = meta.story({
  args: { descriptor: field({ key: "POWENS_CLIENT_SECRET", kind: "secret" }) },
});

export const SecretBlock = meta.story({
  args: {
    descriptor: field({
      key: "ENABLE_BANKING_PRIVATE_KEY",
      kind: "secret-block",
    }),
  },
});

export const Port = meta.story({
  args: {
    descriptor: field({
      key: "SMTP_PORT",
      kind: "port",
      required: false,
      suggestion: "587",
    }),
  },
});

export const Toggle = meta.story({
  args: {
    descriptor: field({
      key: "SMTP_SECURE",
      kind: "toggle",
      required: false,
      value: "true",
    }),
  },
});

export const WithError = meta.story({
  args: { error: "Enter the domain without https://" },
});
