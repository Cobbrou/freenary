import { SidebarFirstStepsView } from "./sidebar-first-steps-view";
import { useFirstSteps } from "./use-first-steps";

export const SidebarFirstSteps = () => (
  <SidebarFirstStepsView state={useFirstSteps()} />
);
