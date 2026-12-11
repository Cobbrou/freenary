import { useQuery } from "@tanstack/react-query";

import { savingsGoalsQueryOptions } from "@/entities/savings-goal";
import { useNow } from "@/shared/lib/calendar-day";
import { widgetQuery } from "@/widgets/dashboard";

import { GoalDialog } from "./goal-dialog";
import { GoalsPageView } from "./goals-page-view";

export const GoalsPage = () => {
  const today = useNow().toPlainDate();
  const goals = widgetQuery(useQuery(savingsGoalsQueryOptions(today)));

  return (
    <GoalsPageView
      goals={goals}
      renderDialog={(dialog) => (
        <GoalDialog
          currency={dialog.currency}
          edited={dialog.edited}
          onOpenChange={dialog.handleOpenChange}
          open={dialog.open}
        />
      )}
    />
  );
};
