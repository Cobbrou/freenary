import { createFileRoute } from "@tanstack/react-router";

import { WealthPage } from "@/pages/wealth";
import { m } from "@/paraglide/messages.js";

import { pageHead } from "../../router/page-head";

export const Route = createFileRoute("/_auth/wealth")({
  component: WealthPage,
  head: pageHead(m.nav_wealth),
});
