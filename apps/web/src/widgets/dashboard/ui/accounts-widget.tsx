import { useOverview } from "../model/queries";
import { AccountsWidgetView } from "./accounts-widget-view";

export const AccountsWidget = ({ title }: { title?: string }) => {
  const query = useOverview();

  return <AccountsWidgetView query={query} title={title} />;
};
