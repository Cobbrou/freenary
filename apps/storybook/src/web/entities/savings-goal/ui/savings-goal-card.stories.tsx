import { Button } from "@freenary/ui/components/button";
import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { SavingsGoalCard } from "@/entities/savings-goal/ui/savings-goal-card";

type Goal = ComponentProps<typeof SavingsGoalCard>["goal"];

const holiday: Goal = {
  accounts: [{ id: "livret-a", name: "Livret A", type: "LIVRET_A" }],
  category: null,
  followsNothing: false,
  id: "holiday",
  leftMinor: 120_000,
  monthlyNeededMinor: 20_000,
  name: "Summer in Lisbon",
  overdue: false,
  reached: false,
  savedMinor: 180_000,
  startedOn: "2026-01-04",
  targetDate: "2027-06-01",
  targetMinor: 300_000,
};

const meta = preview.meta({
  args: { className: "w-80", currency: "EUR", goal: holiday },
  component: SavingsGoalCard,
  title: "App/Entities/Savings goal/Savings goal card",
});

export const OnTrack = meta.story({});

export const NoDeadline = meta.story({
  args: { goal: { ...holiday, monthlyNeededMinor: null, targetDate: null } },
});

export const Reached = meta.story({
  args: {
    goal: {
      ...holiday,
      leftMinor: 0,
      monthlyNeededMinor: null,
      reached: true,
      savedMinor: 300_000,
    },
  },
});

export const Overdue = meta.story({
  args: {
    goal: {
      ...holiday,
      monthlyNeededMinor: null,
      overdue: true,
      targetDate: "2026-06-01",
    },
  },
});

export const FollowsNothing = meta.story({
  args: {
    goal: { ...holiday, accounts: [], followsNothing: true, savedMinor: 0 },
  },
});

export const WithAction = meta.story({
  args: {
    action: (
      <Button size="sm" variant="tertiary">
        Edit
      </Button>
    ),
  },
});
