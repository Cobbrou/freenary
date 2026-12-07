const VARIANTS_WITH_CATALOGUE = new Set(["mock", "powens"]);

export const offersBankCatalogue = (variantId: string): boolean =>
  VARIANTS_WITH_CATALOGUE.has(variantId);
