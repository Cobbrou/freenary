import type { Temporal } from "temporal-polyfill";

import { useMonthSankey } from "@/widgets/dashboard";

import { HomeMoneyFlowView } from "./home-money-flow-view";

export const HomeMoneyFlow = ({ today }: { today: Temporal.PlainDate }) => (
  <HomeMoneyFlowView query={useMonthSankey(today)} />
);
