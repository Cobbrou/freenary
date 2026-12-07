import type { RouterClient } from "@orpc/server";

import { publicProcedure } from "../index";
import { assistantRouter } from "./assistant";
import { authRouter } from "./auth";
import { bankConnectionRouter } from "./bank-connection";
import { bankInstitutionsRouter } from "./bank-institutions";
import { budgetRouter } from "./budget";
import { dashboardsRouter } from "./dashboards";
import { dataExportRouter } from "./data-export";
import { instanceRouter } from "./instance";
import { notificationsRouter } from "./notifications";
import { onboardingRouter } from "./onboarding";
import { portfolioRouter } from "./portfolio";
import { savingsGoalsRouter } from "./savings-goals";
import { settingsRouter } from "./settings";

export const appRouter = {
  assistant: assistantRouter,
  auth: authRouter,
  bankConnection: bankConnectionRouter,
  bankInstitutions: bankInstitutionsRouter,
  budget: budgetRouter,
  dashboards: dashboardsRouter,
  dataExport: dataExportRouter,
  healthCheck: publicProcedure.handler(() => "OK"),
  instance: instanceRouter,
  notifications: notificationsRouter,
  onboarding: onboardingRouter,
  portfolio: portfolioRouter,
  savingsGoals: savingsGoalsRouter,
  settings: settingsRouter,
};

export type AppRouter = typeof appRouter;

export type AppRouterClient = RouterClient<typeof appRouter>;
