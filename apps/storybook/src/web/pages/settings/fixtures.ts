import type { ComponentProps } from "react";
import { Temporal } from "temporal-polyfill";

import type {
  LinkedAccount,
  UserSession,
} from "@/pages/settings/api/auth-queries";
import type { CategoryParentOption } from "@/pages/settings/ui/category-parent-select";
import type { SecurityApiKeyRow } from "@/pages/settings/ui/security-api-key-row";
import type { SecurityPasskeyRow } from "@/pages/settings/ui/security-passkey-row";

type ApiKey = ComponentProps<typeof SecurityApiKeyRow>["apiKey"];

type Passkey = ComponentProps<typeof SecurityPasskeyRow>["passkey"];

const now = Temporal.Now.instant();

const days = (count: number) => ({ hours: 24 * count });

export const apiKeys: ApiKey[] = [
  {
    createdAt: now.subtract(days(40)),
    expiresAt: now.add(days(50)),
    id: "key-1",
    lastRequest: now.subtract({ hours: 2 }),
    name: "Home Assistant",
    start: "fnry_5c2b",
  },
  {
    createdAt: now.subtract(days(3)),
    expiresAt: null,
    id: "key-2",
    lastRequest: null,
    name: "Spreadsheet sync",
    start: "fnry_91ad",
  },
];

export const passkeys: Passkey[] = [
  {
    aaguid: "fbfc3007-154e-4ecc-8c0b-6e020557d7bd",
    backedUp: true,
    counter: 0,
    createdAt: new Date(2026, 8, 14),
    credentialID: "credential-1",
    deviceType: "multiDevice",
    id: "passkey-1",
    name: "MacBook",
    publicKey: "public-key",
    transports: "internal,hybrid",
    userId: "user-1",
  },
  {
    aaguid: "ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4",
    backedUp: false,
    counter: 3,
    createdAt: new Date(2026, 10, 2),
    credentialID: "credential-2",
    deviceType: "singleDevice",
    id: "passkey-2",
    name: "YubiKey",
    publicKey: "public-key-2",
    transports: "usb",
    userId: "user-1",
  },
];

export const sessions: UserSession[] = [
  {
    createdAt: now.subtract(days(3)),
    expiresAt: now.add(days(27)),
    id: "session-1",
    ipAddress: "203.0.113.42",
    token: "token-1",
    updatedAt: now.subtract({ minutes: 5 }),
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  },
  {
    createdAt: now.subtract(days(12)),
    expiresAt: now.add(days(18)),
    id: "session-2",
    ipAddress: "198.51.100.7",
    token: "token-2",
    updatedAt: now.subtract(days(1)),
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  },
];

export const linkedAccounts: LinkedAccount[] = [
  {
    accountId: "camille",
    createdAt: now.subtract(days(200)),
    id: "credential",
    providerId: "credential",
    updatedAt: now.subtract(days(200)),
  },
  {
    accountId: "1098273645",
    createdAt: now.subtract(days(90)),
    id: "google",
    providerId: "google",
    updatedAt: now.subtract(days(90)),
  },
];

export const oauthProviders = [
  { id: "google", name: null },
  { id: "apple", name: null },
  { id: "oidc", name: "Company SSO" },
];

export const parentOptions: CategoryParentOption[] = [
  {
    appearance: { color: "orange", icon: "ForkKnifeIcon" },
    key: "food",
    label: "Food & drink",
  },
  {
    appearance: { color: "purple", icon: "FilmSlateIcon" },
    key: "leisure",
    label: "Leisure",
  },
];
