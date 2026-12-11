import { useQuery } from "@tanstack/react-query";

import { notificationsQueryOptions } from "@/features/notifications";

import { HomeToCheckCtaView } from "./home-to-check-cta-view";

export const HomeToCheckCta = () => {
  const notifications = useQuery(notificationsQueryOptions());
  let count = 0;

  for (const notification of notifications.data?.notifications ?? []) {
    if (notification.type === "transactions_to_check") {
      count += notification.count;
    }
  }

  return <HomeToCheckCtaView count={count} />;
};
