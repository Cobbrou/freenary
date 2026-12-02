import { createFileRoute } from "@tanstack/react-router";

import { GoalsPage } from "@/pages/goals";
import { m } from "@/paraglide/messages.js";

import { pageHead } from "../../router/page-head";

export const Route = createFileRoute("/_auth/goals")({
  component: GoalsPage,
  head: pageHead(m.nav_goals),
});
