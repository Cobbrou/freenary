import { ORPCError } from "@orpc/server";
import { Effect } from "effect";
import { z } from "zod";

import { isOperator, operatorProcedureWith } from "../index";
import { institutions } from "../lib/institutions-cache";
import type {
  CatalogueInstitution,
  InstitutionCatalogue,
  InstitutionCatalogueFailed,
} from "../providers/institution-catalogue";
import { getDefaultProvider } from "../providers/registry";
import type { BankingProvider } from "../providers/types";

interface BankInstitutionsSource {
  forgetInstitutions: (providerId: string) => void;
  isOperatorAccount: (userId: string) => Promise<boolean>;
  provider: () => BankingProvider;
}

const NO_BANKS: readonly CatalogueInstitution[] = [];

const refusalOf = (failure: InstitutionCatalogueFailed) =>
  failure.reason === "missing-token"
    ? new ORPCError("PRECONDITION_FAILED", {
        message: "The bank provider needs a configuration token",
      })
    : new ORPCError("SERVICE_UNAVAILABLE", {
        message: "The bank provider did not answer",
      });

const runCatalogue = <A>(
  operation: Effect.Effect<A, InstitutionCatalogueFailed>
): Promise<A> =>
  Effect.runPromise(
    operation.pipe(
      Effect.tapError((failure) =>
        failure.reason === "provider-error"
          ? Effect.logWarning("Bank provider catalogue failed", failure)
          : Effect.void
      ),
      Effect.mapError(refusalOf)
    )
  );

export const bankInstitutionsRouterWith = ({
  forgetInstitutions,
  isOperatorAccount,
  provider,
}: BankInstitutionsSource) => {
  const operatorProcedure = operatorProcedureWith(isOperatorAccount);

  const catalogueOf = (): {
    catalogue: InstitutionCatalogue | undefined;
    providerId: string;
  } => {
    const current = provider();

    return { catalogue: current.catalogue, providerId: current.id };
  };

  return {
    list: operatorProcedure.handler(async () => {
      const { catalogue } = catalogueOf();

      if (!catalogue) {
        return { banks: NO_BANKS, status: "unsupported" as const };
      }

      const answer = await runCatalogue(
        catalogue.list().pipe(
          Effect.map((banks) => ({ banks, status: "ready" as const })),
          Effect.catchIf(
            (failure) => failure.reason === "missing-token",
            () =>
              Effect.succeed({
                banks: NO_BANKS,
                status: "needs-token" as const,
              })
          )
        )
      );

      return {
        banks: answer.banks.toSorted((left, right) =>
          left.name.localeCompare(right.name)
        ),
        status: answer.status,
      };
    }),

    setActive: operatorProcedure
      .input(
        z.object({ active: z.boolean(), institutionId: z.string().max(128) })
      )
      .handler(async ({ input }) => {
        const { catalogue, providerId } = catalogueOf();

        if (!catalogue) {
          throw new ORPCError("NOT_IMPLEMENTED", {
            message: "This bank provider has no bank catalogue",
          });
        }

        await runCatalogue(
          catalogue.setActive(input.institutionId, input.active)
        );

        forgetInstitutions(providerId);

        return { active: input.active, institutionId: input.institutionId };
      }),
  };
};

export const bankInstitutionsRouter = bankInstitutionsRouterWith({
  forgetInstitutions: institutions.forget,
  isOperatorAccount: isOperator,
  provider: getDefaultProvider,
});
