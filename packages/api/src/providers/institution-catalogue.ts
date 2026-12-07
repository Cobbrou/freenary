import { Data } from "effect";
import type { Effect } from "effect";

export class InstitutionCatalogueFailed extends Data.TaggedError(
  "InstitutionCatalogueFailed"
)<{ cause?: unknown; reason: "missing-token" | "provider-error" }> {
  override readonly message = "Could not manage the provider's banks";
}

export interface CatalogueInstitution {
  id: string;
  name: string;
  country: string;
  active: boolean;
}

export interface InstitutionCatalogue {
  list: () => Effect.Effect<CatalogueInstitution[], InstitutionCatalogueFailed>;
  setActive: (
    institutionId: string,
    active: boolean
  ) => Effect.Effect<void, InstitutionCatalogueFailed>;
}
