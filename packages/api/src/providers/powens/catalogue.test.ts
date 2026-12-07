import { describe, expect, it } from "bun:test";

import { catalogueEntriesOf } from "./catalogue";

const connector = {
  countries: [{ id: "fr" }, { id: "de" }],
  hidden: false,
  name: "Revolut",
  products: ["bank"],
  restricted: false,
  uuid: "revolut-uuid",
};

describe("catalogueEntriesOf", () => {
  it("reads a hidden connector as a bank that is not activated", () => {
    expect(catalogueEntriesOf({ ...connector, hidden: true })).toEqual([
      { active: false, country: "FR", id: "revolut-uuid", name: "Revolut" },
    ]);
  });

  it("reads a connector that is not hidden as an activated bank", () => {
    expect(catalogueEntriesOf({ ...connector, hidden: null })).toEqual([
      { active: true, country: "FR", id: "revolut-uuid", name: "Revolut" },
    ]);
  });

  it("leaves out a restricted connector and one without bank data", () => {
    expect(catalogueEntriesOf({ ...connector, restricted: true })).toEqual([]);
    expect(catalogueEntriesOf({ ...connector, products: ["pay"] })).toEqual([]);
  });
});
