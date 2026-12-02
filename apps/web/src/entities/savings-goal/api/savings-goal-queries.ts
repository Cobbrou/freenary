import type { AppRouter } from "@freenary/api/routers/index";
import type { InferRouterOutputs } from "@orpc/server";

import { orpc } from "@/shared/api";

export type SavingsGoal =
  InferRouterOutputs<AppRouter>["savingsGoals"]["list"]["goals"][number];

export const savingsGoalsQueryOptions = (today: Date) =>
  orpc.savingsGoals.list.queryOptions({ input: { today } });
