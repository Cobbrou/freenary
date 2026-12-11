import { authClient } from "@/shared/auth";

import type { UserSession } from "../api/auth-queries";
import { useSessionRevocation } from "../model/use-session-revocation";
import { SecuritySessionsSectionView } from "./security-sessions-section-view";

interface SecuritySessionsSectionProps {
  isPending: boolean;
  sessions: UserSession[] | undefined;
}

export const SecuritySessionsSection = ({
  isPending,
  sessions,
}: SecuritySessionsSectionProps) => {
  const { data: activeSession } = authClient.useSession();
  const {
    isRevokingOthers,
    revokeOtherSessions,
    revokeSession,
    revokingToken,
  } = useSessionRevocation();

  return (
    <SecuritySessionsSectionView
      currentToken={activeSession?.session.token}
      isPending={isPending}
      isRevokingOthers={isRevokingOthers}
      onRevoke={revokeSession}
      onRevokeOthers={() => revokeOtherSessions()}
      revokingToken={revokingToken}
      sessions={sessions}
    />
  );
};
