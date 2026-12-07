import { ORPCError } from "@orpc/server";
import { Effect } from "effect";

import type { BankingProvider, ProviderInstitution } from "../providers/types";

export const activateInstitutionWith =
  (forgetInstitutions: (providerId: string) => void) =>
  async (
    provider: Pick<BankingProvider, "catalogue" | "id">,
    institution: ProviderInstitution
  ): Promise<void> => {
    if (institution.active !== false) {
      return;
    }

    const { catalogue } = provider;

    if (!catalogue) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Bank institution is not available",
      });
    }

    await Effect.runPromise(
      catalogue.setActive(institution.id, true).pipe(
        Effect.tapError((failure) =>
          Effect.logWarning("Bank activation before consent failed", failure)
        ),
        Effect.mapError(
          () =>
            new ORPCError("SERVICE_UNAVAILABLE", {
              message: "Could not activate the bank",
            })
        )
      )
    );

    forgetInstitutions(provider.id);
  };
