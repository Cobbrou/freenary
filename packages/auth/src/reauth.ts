import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  sessionMiddleware,
} from "better-auth/api";
import * as z from "zod";

import { MAX_PASSWORD_LENGTH, REAUTH_WINDOW_SECONDS } from "./policy";

const MILLISECONDS_PER_SECOND = 1000;

export const REAUTH_WINDOW_MS = REAUTH_WINDOW_SECONDS * MILLISECONDS_PER_SECOND;

export const reauthIdentifierOf = (sessionId: string): string =>
  `reauth:${sessionId}`;

export const reauth = () =>
  ({
    endpoints: {
      reauthenticate: createAuthEndpoint(
        "/reauthenticate",
        {
          body: z.object({ password: z.string().max(MAX_PASSWORD_LENGTH) }),
          method: "POST",
          use: [sessionMiddleware],
        },
        async (ctx) => {
          const { session } = ctx.context.session;
          const account =
            await ctx.context.internalAdapter.findCredentialAccount(
              session.userId
            );

          const hash = account?.password ?? null;

          const isPasswordRight =
            hash !== null &&
            (await ctx.context.password.verify({
              hash,
              password: ctx.body.password,
            }));

          if (!isPasswordRight) {
            throw APIError.from("BAD_REQUEST", {
              code: "INVALID_PASSWORD",
              message: "Invalid password",
            });
          }

          await ctx.context.internalAdapter.createVerificationValue({
            expiresAt: new Date(Date.now() + REAUTH_WINDOW_MS),
            identifier: reauthIdentifierOf(session.id),
            value: session.userId,
          });

          return ctx.json({ status: true });
        }
      ),
    },
    id: "reauth",
  }) satisfies BetterAuthPlugin;
