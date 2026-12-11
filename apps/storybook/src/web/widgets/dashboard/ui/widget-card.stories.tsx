import { Skeleton } from "@freenary/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  HeadlineAmount,
  WidgetAction,
  WidgetCaption,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetHint,
  WidgetLoading,
} from "@/widgets/dashboard/ui/widget-card";

const meta = preview.meta({
  args: { children: null, className: "w-80", title: "Net worth" },
  component: WidgetCard,
  title: "App/Widgets/Dashboard/Widget card",
});

export const Filled = meta.story({
  args: {
    action: (
      <WidgetAction>
        <Link to="/">See accounts</Link>
      </WidgetAction>
    ),
    children: (
      <>
        <HeadlineAmount>€48,210.33</HeadlineAmount>
        <WidgetCaption tone="positive">+€1,240 since last month</WidgetCaption>
        <WidgetHint>Across 4 accounts</WidgetHint>
      </>
    ),
  },
});

export const Falling = meta.story({
  args: {
    children: (
      <>
        <HeadlineAmount>€2,310.00</HeadlineAmount>
        <WidgetCaption tone="negative">−€410 since last month</WidgetCaption>
      </>
    ),
    title: "Current accounts",
  },
});

export const Loading = meta.story({
  args: {
    children: (
      <WidgetLoading label="Loading net worth">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-52" />
      </WidgetLoading>
    ),
  },
});

export const Failed = meta.story({
  args: {
    children: (
      <WidgetError
        isRetrying={false}
        message="Net worth could not load."
        onRetry={fn()}
      />
    ),
  },
});

export const Retrying = meta.story({
  args: {
    children: (
      <WidgetError
        isRetrying
        message="Net worth could not load."
        onRetry={fn()}
      />
    ),
  },
});

export const Empty = meta.story({
  args: {
    children: (
      <WidgetEmpty>Connect a bank to see your net worth here.</WidgetEmpty>
    ),
  },
});
