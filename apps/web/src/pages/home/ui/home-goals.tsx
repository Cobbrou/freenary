import { useQuery } from "@tanstack/react-query";
import type { Temporal } from "temporal-polyfill";

import { savingsGoalsQueryOptions } from "@/entities/savings-goal";
import { widgetQuery } from "@/widgets/dashboard";

import { HomeGoalsView } from "./home-goals-view";

export const HomeGoals = ({ today }: { today: Temporal.PlainDate }) => (
  <HomeGoalsView
    goals={widgetQuery(useQuery(savingsGoalsQueryOptions(today)))}
  />
);
