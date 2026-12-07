import { describe, expect, it } from "bun:test";

import { call } from "@orpc/server";
import { Effect } from "effect";

import { InstitutionCatalogueFailed } from "../providers/institution-catalogue";
import type { CatalogueInstitution } from "../providers/institution-catalogue";
import { mockProvider } from "../providers/mock";
import type { BankingProvider } from "../providers/types";
import { codeOf, contextOf } from "../testing";
import { bankInstitutionsRouterWith } from "./bank-institutions";

const OPERATOR = "operator";

const REVOLUT: CatalogueInstitution = {
  active: false,
  country: "FR",
  id: "revolut-uuid",
  name: "Revolut",
};

const BOURSORAMA: CatalogueInstitution = {
  active: true,
  country: "FR",
  id: "boursorama-uuid",
  name: "Boursorama",
};

const catalogueProvider = (
  failure: InstitutionCatalogueFailed | null = null
) => {
  const banks = new Map([REVOLUT, BOURSORAMA].map((bank) => [bank.id, bank]));
  const provider: BankingProvider = {
    ...mockProvider,
    catalogue: {
      list: () =>
        failure === null
          ? Effect.succeed([...banks.values()])
          : Effect.fail(failure),
      setActive: (institutionId, active) => {
        if (failure !== null) {
          return Effect.fail(failure);
        }

        const bank = banks.get(institutionId);

        if (bank) {
          banks.set(institutionId, { ...bank, active });
        }

        return Effect.void;
      },
    },
    id: "powens",
  };

  return { banks, provider };
};

const routerOf = (provider: BankingProvider) => {
  const forgotten: string[] = [];
  const router = bankInstitutionsRouterWith({
    forgetInstitutions: (providerId) => {
      forgotten.push(providerId);
    },
    isOperatorAccount: (userId) => Promise.resolve(userId === OPERATOR),
    provider: () => provider,
  });

  return { forgotten, router };
};

describe("bankInstitutions.list", () => {
  it("lists every bank of the catalogue by name, with whether it is active", async () => {
    const { router } = routerOf(catalogueProvider().provider);

    expect(
      await call(router.list, undefined, { context: contextOf(OPERATOR) })
    ).toEqual({ banks: [BOURSORAMA, REVOLUT], status: "ready" });
  });

  it("asks for a configuration token when the provider has none", async () => {
    const { router } = routerOf(
      catalogueProvider(
        new InstitutionCatalogueFailed({ reason: "missing-token" })
      ).provider
    );

    expect(
      await call(router.list, undefined, { context: contextOf(OPERATOR) })
    ).toEqual({ banks: [], status: "needs-token" });
  });

  it("answers unsupported for a provider with no catalogue", async () => {
    const { catalogue: _catalogue, ...withoutCatalogue } = mockProvider;
    const { router } = routerOf(withoutCatalogue);

    expect(
      await call(router.list, undefined, { context: contextOf(OPERATOR) })
    ).toEqual({ banks: [], status: "unsupported" });
  });

  it("answers SERVICE_UNAVAILABLE when the provider fails", async () => {
    const { router } = routerOf(
      catalogueProvider(
        new InstitutionCatalogueFailed({ reason: "provider-error" })
      ).provider
    );

    expect(
      await codeOf(
        call(router.list, undefined, { context: contextOf(OPERATOR) })
      )
    ).toBe("SERVICE_UNAVAILABLE");
  });

  it("refuses a member who is not the operator", async () => {
    const { router } = routerOf(catalogueProvider().provider);

    expect(
      await codeOf(
        call(router.list, undefined, { context: contextOf("member") })
      )
    ).toBe("FORBIDDEN");
  });
});

describe("bankInstitutions.setActive", () => {
  it("activates a bank and forgets the provider's cached bank list", async () => {
    const { banks, provider } = catalogueProvider();
    const { forgotten, router } = routerOf(provider);

    expect(
      await call(
        router.setActive,
        { active: true, institutionId: REVOLUT.id },
        { context: contextOf(OPERATOR) }
      )
    ).toEqual({ active: true, institutionId: REVOLUT.id });

    expect(banks.get(REVOLUT.id)?.active).toBe(true);
    expect(forgotten).toEqual(["powens"]);
  });

  it("refuses without a configuration token, and keeps the cached list", async () => {
    const { forgotten, router } = routerOf(
      catalogueProvider(
        new InstitutionCatalogueFailed({ reason: "missing-token" })
      ).provider
    );

    expect(
      await codeOf(
        call(
          router.setActive,
          { active: true, institutionId: REVOLUT.id },
          { context: contextOf(OPERATOR) }
        )
      )
    ).toBe("PRECONDITION_FAILED");

    expect(forgotten).toEqual([]);
  });

  it("refuses a member who is not the operator, and changes nothing", async () => {
    const { banks, provider } = catalogueProvider();
    const { router } = routerOf(provider);

    expect(
      await codeOf(
        call(
          router.setActive,
          { active: true, institutionId: REVOLUT.id },
          { context: contextOf("member") }
        )
      )
    ).toBe("FORBIDDEN");

    expect(banks.get(REVOLUT.id)?.active).toBe(false);
  });
});
