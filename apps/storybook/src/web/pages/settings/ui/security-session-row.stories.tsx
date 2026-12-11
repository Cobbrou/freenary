import type { ComponentProps } from "react";
import { fn } from "storybook/test";
import { Temporal } from "temporal-polyfill";

import preview from "#.storybook/preview";
import { SecuritySessionRow } from "@/pages/settings/ui/security-session-row";

import { RowList, useDateFormatter } from "../row-list";

type Session = ComponentProps<typeof SecuritySessionRow>["session"];

const now = Temporal.Now.instant();

const macSafari: Session = {
  createdAt: now.subtract({ hours: 24 * 3 }),
  expiresAt: now.add({ hours: 24 * 27 }),
  id: "session-1",
  ipAddress: "203.0.113.42",
  token: "token-1",
  updatedAt: now.subtract({ minutes: 5 }),
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
};

const Row = ({
  isCurrent,
  isRevoking,
  session,
}: {
  isCurrent: boolean;
  isRevoking: boolean;
  session: Session;
}) => {
  const formatter = useDateFormatter();

  return (
    <RowList>
      {(registerItem) => (
        <SecuritySessionRow
          formatter={formatter}
          index={0}
          isCurrent={isCurrent}
          isRevoking={isRevoking}
          onRevoke={fn()}
          registerItem={registerItem}
          session={session}
        />
      )}
    </RowList>
  );
};

const meta = preview.meta({
  args: { isCurrent: false, isRevoking: false, session: macSafari },
  component: Row,
  title: "App/Pages/Settings/Security session row",
});

export const OtherDevice = meta.story({});

export const ThisDevice = meta.story({ args: { isCurrent: true } });

export const UnknownDevice = meta.story({
  args: { session: { ...macSafari, ipAddress: null, userAgent: null } },
});

export const Revoking = meta.story({ args: { isRevoking: true } });
