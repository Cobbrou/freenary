import {
  Card,
  CardAction,
  CardButton,
  CardContent,
  CardDescription,
  CardEyebrow,
  CardFeature,
  CardFooter,
  CardGroup,
  CardHeader,
  CardMedia,
  CardTitle,
} from "@freenary/ui/components/card";
import { defaultIcons } from "@freenary/ui/lib/icon-context";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Card,
  decorators: [
    (Story) => (
      <div className="w-104">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Card",
});

export const Default = meta.story({
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardEyebrow>March 2026</CardEyebrow>
        <CardTitle>Spending</CardTitle>
        <CardDescription>€1,842.10 across 64 transactions.</CardDescription>
        <CardAction>
          <CardButton variant="ghost">See all</CardButton>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">
          Groceries and rent make up 61% of this month.
        </p>
      </CardContent>
      <CardFooter>
        <CardButton icon={defaultIcons["arrow-right"]} iconPosition="end">
          Open budget
        </CardButton>
      </CardFooter>
    </Card>
  ),
});

export const Selectable = meta.story({
  render: () => (
    <Card label="Powens" onClick={fn()} selected>
      <CardHeader>
        <CardMedia icon={defaultIcons.lock} />
        <CardTitle>Powens</CardTitle>
        <CardDescription>Connect French and European banks.</CardDescription>
      </CardHeader>
    </Card>
  ),
});

export const Dismissible = meta.story({
  render: () => (
    <Card dismissible onDismiss={fn()}>
      <CardHeader>
        <CardTitle>Connect your first bank</CardTitle>
        <CardDescription>
          Transactions arrive on their own after that.
        </CardDescription>
      </CardHeader>
    </Card>
  ),
});

export const Features = meta.story({
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>What you get</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <CardFeature
          description="Every account in one place."
          icon={defaultIcons.users}
          title="Shared household"
        />
        <CardFeature
          description="Your server, your data."
          icon={defaultIcons.lock}
          title="Self-hosted"
        />
      </CardContent>
    </Card>
  ),
});

export const Group = meta.story({
  render: () => (
    <CardGroup columns={2}>
      <Card index={0} label="Current account" onClick={fn()}>
        <CardHeader>
          <CardTitle>Current account</CardTitle>
          <CardDescription>€2,310.44</CardDescription>
        </CardHeader>
      </Card>
      <Card index={1} label="Savings" onClick={fn()}>
        <CardHeader>
          <CardTitle>Savings</CardTitle>
          <CardDescription>€12,904.00</CardDescription>
        </CardHeader>
      </Card>
    </CardGroup>
  ),
});
