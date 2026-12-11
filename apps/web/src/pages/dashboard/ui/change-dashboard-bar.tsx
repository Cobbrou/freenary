import { useDashboardChange } from "../model/use-dashboard-change";
import { ChangeDashboardBarView } from "./change-dashboard-bar-view";

interface ChangeDashboardBarProps {
  conversationId: string | null;
  dashboardId: string;
  serverModel: string | null;
}

export const ChangeDashboardBar = ({
  conversationId,
  dashboardId,
  serverModel,
}: ChangeDashboardBarProps) => {
  const { chatId, error, model, reply, requestChange, working } =
    useDashboardChange({ conversationId, dashboardId, serverModel });

  return (
    <ChangeDashboardBarView
      chatId={chatId}
      errorMessage={error ? error.message : null}
      isUnavailable={model.selected === null}
      onRequestChange={requestChange}
      reply={reply}
      working={working}
    />
  );
};
