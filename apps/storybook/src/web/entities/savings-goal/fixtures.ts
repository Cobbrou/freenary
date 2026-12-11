import type { ComponentProps } from "react";

import type { SavingsGoalCard } from "@/entities/savings-goal/ui/savings-goal-card";

type Goal = ComponentProps<typeof SavingsGoalCard>["goal"];

export const holiday: Goal = {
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

export const emergencyFund: Goal = {
  ...holiday,
  id: "emergency",
  leftMinor: 0,
  monthlyNeededMinor: null,
  name: "Emergency fund",
  reached: true,
  savedMinor: 600_000,
  targetDate: null,
  targetMinor: 600_000,
};

export const newCar: Goal = {
  ...holiday,
  accounts: [],
  followsNothing: true,
  id: "car",
  leftMinor: 1_200_000,
  monthlyNeededMinor: 50_000,
  name: "New car",
  savedMinor: 0,
  targetDate: "2028-12-01",
  targetMinor: 1_200_000,
};

export const goals = [holiday, emergencyFund, newCar];
