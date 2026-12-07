import { describe, expect, it } from "bun:test";

import { Effect } from "effect";

import { InstitutionCatalogueFailed } from "../providers/institution-catalogue";
import { activateInstitutionWith } from "./activate-institution";

const revolut = { country: "GB", id: "revolut", name: "Revolut" };

const providerWith = (fails: boolean) => {
  const activated: string[] = [];

  return {
    activated,
    provider: {
      catalogue: {
        list: () => Effect.succeed([]),
        setActive: (institutionId: string) =>
          fails
            ? Effect.fail(
                new InstitutionCatalogueFailed({ reason: "provider-error" })
              )
            : Effect.sync(() => {
                activated.push(institutionId);
              }),
      },
      id: "powens",
    },
  };
};

describe("activateInstitutionWith", () => {
  it("activates a bank that is not activated, then forgets the cached list", async () => {
    const forgotten: string[] = [];
    const { activated, provider } = providerWith(false);

    await activateInstitutionWith((id) => forgotten.push(id))(provider, {
      ...revolut,
      active: false,
    });

    expect(activated).toEqual(["revolut"]);
    expect(forgotten).toEqual(["powens"]);
  });

  it("leaves an activated bank alone", async () => {
    const { activated, provider } = providerWith(false);

    await activateInstitutionWith(() => {})(provider, revolut);

    expect(activated).toEqual([]);
  });

  it("answers SERVICE_UNAVAILABLE when the provider refuses, and keeps the list", async () => {
    const forgotten: string[] = [];
    const { provider } = providerWith(true);

    const refused = activateInstitutionWith((id) => forgotten.push(id))(
      provider,
      { ...revolut, active: false }
    );

    await expect(refused).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });

    expect(forgotten).toEqual([]);
  });
});
