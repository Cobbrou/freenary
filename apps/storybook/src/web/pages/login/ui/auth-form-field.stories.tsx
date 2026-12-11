import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthFormField } from "@/pages/login/ui/auth-form-field";

const ControlledAuthFormField = ({
  errors,
  onBlur,
  type,
}: {
  errors: (string | undefined)[];
  onBlur: () => void;
  type?: string;
}) => {
  const [value, setValue] = useState("");

  return (
    <AuthFormField
      autoComplete="email"
      errors={errors}
      id="email"
      label="Email"
      onBlur={onBlur}
      onChange={setValue}
      placeholder="you@example.com"
      type={type}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: { errors: [], onBlur: fn(), type: "email" },
  component: ControlledAuthFormField,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth form field",
});

export const Default = meta.story({});

export const WithError = meta.story({
  args: { errors: ["Enter a valid email address"] },
});
