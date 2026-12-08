import { useSidebar } from "@freenary/ui/components/sidebar";
import { useNavigate } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";
import { Temporal } from "temporal-polyfill";

import type { Transaction } from "@/entities/budget";
import {
  NotificationCenter,
  useNotificationCenter,
} from "@/features/notifications";
import type {
  NotificationCenterState,
  NotificationEntry,
} from "@/features/notifications";
import {
  TransactionDetailDrawer,
  TransactionsToCheckDrawer,
} from "@/features/transaction-details";
import { client } from "@/shared/api";
import { dateOf } from "@/shared/lib/date-boundary";

const EVERY_DATE = {
  from: dateOf(Temporal.Instant.from("1970-01-01T00:00:00.000Z")),
  to: dateOf(Temporal.Instant.from("9999-12-31T23:59:59.999Z")),
};

type OpenNotification = (notification: NotificationEntry) => void;

const NotificationDestinations = ({
  children,
  finalFocus,
}: {
  children: (open: OpenNotification) => ReactNode;
  finalFocus: RefObject<HTMLElement | null>;
}) => {
  const navigate = useNavigate();
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [income, setIncome] = useState<Transaction | null>(null);

  const handleOpen = useCallback(
    async (notification: NotificationEntry) => {
      if (notification.type === "transactions_to_check") {
        setIsReviewOpen(true);

        return;
      }

      const transactionId = notification.income?.transactionId;

      if (transactionId === null || transactionId === undefined) {
        void navigate({ to: "/budget/transactions" });

        return;
      }

      const page = await client.budget.getTransactions({
        ...EVERY_DATE,
        limit: 1,
        transactionId,
      });

      setIncome(page.transactions[0] ?? null);
    },
    [navigate]
  );

  return (
    <>
      {children((notification) => {
        void handleOpen(notification);
      })}
      <TransactionsToCheckDrawer
        finalFocus={finalFocus}
        onOpenChange={setIsReviewOpen}
        open={isReviewOpen}
      />
      <TransactionDetailDrawer
        onOpenChange={(open) => {
          if (!open) {
            setIncome(null);
          }
        }}
        open={income !== null}
        transaction={income}
      />
    </>
  );
};

interface ShellNotifications {
  state: NotificationCenterState;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

const ShellNotificationsContext = createContext<ShellNotifications | null>(
  null
);

export const useShellNotifications = () => {
  const value = useContext(ShellNotificationsContext);

  if (value === null) {
    throw new Error(
      "useShellNotifications must be used within ShellNotificationsProvider."
    );
  }

  return value;
};

const ShellNotificationsValue = ({
  children,
  openNotification,
  triggerRef,
}: {
  children: ReactNode;
  openNotification: OpenNotification;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) => {
  const { setOpenMobile } = useSidebar();
  const state = useNotificationCenter((notification) => {
    setOpenMobile(false);
    openNotification(notification);
  });

  const value = useMemo(() => ({ state, triggerRef }), [state, triggerRef]);

  return (
    <ShellNotificationsContext.Provider value={value}>
      {children}
    </ShellNotificationsContext.Provider>
  );
};

export const ShellNotificationsProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <NotificationDestinations finalFocus={triggerRef}>
      {(openNotification) => (
        <ShellNotificationsValue
          openNotification={openNotification}
          triggerRef={triggerRef}
        >
          {children}
        </ShellNotificationsValue>
      )}
    </NotificationDestinations>
  );
};

export const SidebarNotifications = () => {
  const { state, triggerRef } = useShellNotifications();

  return <NotificationCenter state={state} triggerRef={triggerRef} />;
};
