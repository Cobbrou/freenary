import { queryOptions } from "@tanstack/react-query";
import type { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { authClient } from "@/shared/auth";
import { instantOf } from "@/shared/lib/date-boundary";

export interface UserSession {
  createdAt: Temporal.Instant;
  expiresAt: Temporal.Instant;
  id: string;
  ipAddress?: string | null;
  token: string;
  updatedAt: Temporal.Instant;
  userAgent?: string | null;
}

export interface LinkedAccount {
  accountId: string;
  createdAt: Temporal.Instant;
  id: string;
  providerId: string;
  updatedAt: Temporal.Instant;
}

export interface ApiKeySummary {
  createdAt: Temporal.Instant;
  expiresAt: Temporal.Instant | null;
  id: string;
  lastRequest: Temporal.Instant | null;
  name: string | null;
  start: string | null;
}

export const CREDENTIAL_PROVIDER_ID = "credential";

export const AUTH_SESSIONS_QUERY_KEY = ["auth", "sessions"];
export const AUTH_ACCOUNTS_QUERY_KEY = ["auth", "accounts"];
export const AUTH_API_KEYS_QUERY_KEY = ["auth", "api-keys"];

export const authSessionsQueryOptions = () =>
  queryOptions<UserSession[]>({
    queryFn: async () => {
      const { data: sessions, error } = await authClient.listSessions();

      if (error) {
        throw new Error(error.message ?? m.settings_sessions_load_error());
      }

      return sessions.map((session) => ({
        ...session,
        createdAt: instantOf(session.createdAt),
        expiresAt: instantOf(session.expiresAt),
        updatedAt: instantOf(session.updatedAt),
      }));
    },
    queryKey: AUTH_SESSIONS_QUERY_KEY,
  });

export const authAccountsQueryOptions = () =>
  queryOptions<LinkedAccount[]>({
    queryFn: async () => {
      const { data: accounts, error } = await authClient.listAccounts();

      if (error) {
        throw new Error(error.message ?? m.settings_accounts_load_error());
      }

      return accounts.map((account) => ({
        ...account,
        createdAt: instantOf(account.createdAt),
        updatedAt: instantOf(account.updatedAt),
      }));
    },
    queryKey: AUTH_ACCOUNTS_QUERY_KEY,
  });

export const authApiKeysQueryOptions = () =>
  queryOptions<ApiKeySummary[]>({
    queryFn: async () => {
      const { data: listing, error } = await authClient.apiKey.list();

      if (error) {
        throw new Error(error.message ?? m.settings_api_keys_load_error());
      }

      return listing.apiKeys.map((apiKey) => ({
        createdAt: instantOf(apiKey.createdAt),
        expiresAt:
          apiKey.expiresAt === null ? null : instantOf(apiKey.expiresAt),
        id: apiKey.id,
        lastRequest:
          apiKey.lastRequest === null ? null : instantOf(apiKey.lastRequest),
        name: apiKey.name,
        start: apiKey.start,
      }));
    },
    queryKey: AUTH_API_KEYS_QUERY_KEY,
  });
