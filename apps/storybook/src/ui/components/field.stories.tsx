import { Checkbox } from "@freenary/ui/components/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Field,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Field",
});

export const Vertical = meta.story({
  render: () => (
    <Field>
      <FieldLabel htmlFor="instance-url">Instance URL</FieldLabel>
      <Input id="instance-url" placeholder="https://freenary.example.com" />
      <FieldDescription>
        The address members open in their browser.
      </FieldDescription>
    </Field>
  ),
});

export const Invalid = meta.story({
  render: () => (
    <Field data-invalid>
      <FieldLabel htmlFor="secret">Secret</FieldLabel>
      <Input aria-invalid defaultValue="short" id="secret" />
      <FieldError errors={[{ message: "Use at least 32 characters." }]} />
    </Field>
  ),
});

export const Horizontal = meta.story({
  render: () => (
    <Field orientation="horizontal">
      <Checkbox aria-labelledby="weekly-title" defaultChecked />
      <FieldContent>
        <FieldTitle id="weekly-title">Weekly summary</FieldTitle>
        <FieldDescription>
          An email every Monday with last week’s spending.
        </FieldDescription>
      </FieldContent>
    </Field>
  ),
});

export const Set = meta.story({
  render: () => (
    <FieldSet>
      <FieldLegend>Profile</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="first-name">First name</FieldLabel>
          <Input defaultValue="Camille" id="first-name" />
        </Field>
        <FieldSeparator>or</FieldSeparator>
        <Field>
          <FieldLabel htmlFor="nickname">Nickname</FieldLabel>
          <Input id="nickname" />
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
});
