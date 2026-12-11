import type { ComponentProps } from "react";
import { fn } from "storybook/test";
import { Temporal } from "temporal-polyfill";

import preview from "#.storybook/preview";
import { SecurityApiKeyRow } from "@/pages/settings/ui/security-api-key-row";

import { RowList, useDateFormatter } from "../row-list";

type ApiKey = ComponentProps<typeof SecurityApiKeyRow>["apiKey"];

const now = Temporal.Now.instant();

const homeAssistant: ApiKey = {
  createdAt: now.subtract({ hours: 24 * 40 }),
  expiresAt: now.add({ hours: 24 * 50 }),
  id: "key-1",
  lastRequest: now.subtract({ hours: 2 }),
  name: "Home Assistant",
  start: "fnry_5c2b",
};

const Row = ({
  apiKey,
  isRevoking,
}: {
  apiKey: ApiKey;
  isRevoking: boolean;
}) => {
  const formatter = useDateFormatter();

  return (
    <RowList>
      {(registerItem) => (
        <SecurityApiKeyRow
          apiKey={apiKey}
          formatter={formatter}
          index={0}
          isRevoking={isRevoking}
          onRevoke={fn()}
          registerItem={registerItem}
        />
      )}
    </RowList>
  );
};

const meta = preview.meta({
  args: { apiKey: homeAssistant, isRevoking: false },
  component: Row,
  title: "App/Pages/Settings/Security API key row",
});

export const Active = meta.story({});

export const NeverUsed = meta.story({
  args: { apiKey: { ...homeAssistant, lastRequest: null } },
});

export const NoExpiry = meta.story({
  args: { apiKey: { ...homeAssistant, expiresAt: null } },
});

export const Unnamed = meta.story({
  args: { apiKey: { ...homeAssistant, name: null } },
});

export const Revoking = meta.story({ args: { isRevoking: true } });
