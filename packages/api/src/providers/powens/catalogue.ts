import { settings } from "@freenary/instance-config";
import { Effect, Option } from "effect";

import { InstitutionCatalogueFailed } from "../institution-catalogue";
import type {
  CatalogueInstitution,
  InstitutionCatalogue,
} from "../institution-catalogue";
import {
  PowensConnectorSchema,
  PowensConnectorsSchema,
  powensJson,
} from "./client";
import type { PowensConnector } from "./client";

const BANK_DATA_PRODUCTS = { bank: true, wealth: true } satisfies Record<
  string,
  true
>;

export const hasBankDataProduct = (connector: PowensConnector): boolean =>
  (connector.products ?? []).some((product) =>
    Object.hasOwn(BANK_DATA_PRODUCTS, product)
  );

const requireConfigToken = Effect.suspend(() =>
  Option.match(Option.fromNullishOr(settings.POWENS_CONFIG_TOKEN), {
    onNone: () =>
      Effect.fail(new InstitutionCatalogueFailed({ reason: "missing-token" })),
    onSome: Effect.succeed,
  })
);

const providerError = (cause: unknown) =>
  new InstitutionCatalogueFailed({ cause, reason: "provider-error" });

export const catalogueEntriesOf = (
  connector: PowensConnector
): CatalogueInstitution[] =>
  hasBankDataProduct(connector) && connector.restricted !== true
    ? [
        {
          active: connector.hidden !== true,
          country: connector.countries?.[0]?.id.toUpperCase() ?? "",
          id: connector.uuid,
          name: connector.name ?? connector.uuid,
        },
      ]
    : [];

const list = Effect.fn("powens.catalogue.list")(function* list() {
  const token = yield* requireConfigToken;
  const listed = yield* Effect.mapError(
    powensJson(
      "connector catalogue",
      PowensConnectorsSchema,
      "/connectors?expand=countries",
      { token }
    ),
    providerError
  );

  return (listed.connectors ?? []).flatMap(catalogueEntriesOf);
});

const setActive = Effect.fn("powens.catalogue.setActive")(function* setActive(
  institutionId: string,
  active: boolean
) {
  const token = yield* requireConfigToken;

  yield* Effect.mapError(
    powensJson(
      "connector activation",
      PowensConnectorSchema,
      `/connectors/${encodeURIComponent(institutionId)}`,
      {
        body: JSON.stringify({ hidden: !active }),
        method: "PUT",
        token,
      }
    ),
    providerError
  );
});

export const powensCatalogue: InstitutionCatalogue = { list, setActive };
