import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useMemo, useRef } from "react";
import { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { authClient } from "@/shared/auth";

import type { UserSession } from "../api/auth-queries";
import { useSessionRevocation } from "../model/use-session-revocation";
import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import { SecuritySessionRow } from "./security-session-row";
import { SettingsRowList } from "./settings-row-list";
import { SettingsCard, SettingsPane } from "./settings-section";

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

  const listRef = useRef<HTMLUListElement>(null);
  const hover = useFluidHover(listRef, {
    axis: "y",
    gapClick: false,
    nearest: true,
  });

  const locale = getLocale();
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    [locale]
  );

  const currentToken = activeSession?.session.token;
  const ordered = useMemo(
    () =>
      (sessions ?? []).toSorted((left, right) => {
        if (left.token === currentToken) {
          return -1;
        }

        if (right.token === currentToken) {
          return 1;
        }

        return Temporal.Instant.compare(right.createdAt, left.createdAt);
      }),
    [currentToken, sessions]
  );

  const otherCount = ordered.filter(
    (item) => item.token !== currentToken
  ).length;

  const renderRows = () => {
    if (isPending) {
      return (
        <SecurityRowsSkeleton loadingLabel={m.settings_sessions_loading()} />
      );
    }

    if (sessions === undefined) {
      return (
        <p className="text-muted-foreground">
          {m.settings_sessions_load_error()}
        </p>
      );
    }

    if (ordered.length === 0) {
      return (
        <p className="text-muted-foreground">{m.settings_sessions_empty()}</p>
      );
    }

    return (
      <SettingsRowList hover={hover} ref={listRef}>
        {ordered.map((item, index) => (
          <SecuritySessionRow
            formatter={formatter}
            index={index}
            isCurrent={item.token === currentToken}
            isRevoking={revokingToken === item.token}
            key={item.id}
            onRevoke={revokeSession}
            registerItem={hover.registerItem}
            session={item}
          />
        ))}
      </SettingsRowList>
    );
  };

  return (
    <SettingsPane
      action={
        otherCount > 0 ? (
          <Dialog alert>
            <DialogTrigger render={<Button variant="tertiary" />}>
              {m.settings_sessions_revoke_others()}
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {m.settings_sessions_revoke_others_title()}
                </DialogTitle>
                <DialogDescription>
                  {m.settings_sessions_revoke_others_description({
                    count: otherCount,
                  })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="tertiary" />}>
                  {m.settings_cancel()}
                </DialogClose>
                <Button
                  loading={isRevokingOthers}
                  onClick={() => revokeOtherSessions()}
                  variant="destructive"
                >
                  {m.settings_sessions_revoke_others_confirm()}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null
      }
      description={m.settings_sessions_description()}
      title={m.settings_tab_sessions()}
    >
      <SettingsCard>{renderRows()}</SettingsCard>
    </SettingsPane>
  );
};
