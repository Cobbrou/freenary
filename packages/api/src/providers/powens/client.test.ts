import { describe, expect, test } from "bun:test";

import { Effect, Exit } from "effect";

import { samePowensOrigin } from "./client";

const FIRST_PAGE =
  "https://acme-sandbox.biapi.pro/2.0/users/me/accounts/1/transactions";

const nextPageOf = (href: string) =>
  Effect.runSyncExit(samePowensOrigin(FIRST_PAGE, href));

describe("samePowensOrigin", () => {
  test("follows a next page on the Powens host", () => {
    expect(nextPageOf(`${FIRST_PAGE}?offset=1000`)).toEqual(
      Exit.succeed(`${FIRST_PAGE}?offset=1000`)
    );
  });

  test("resolves a relative next page against the Powens host", () => {
    expect(
      nextPageOf("/2.0/users/me/accounts/1/transactions?offset=1000")
    ).toEqual(Exit.succeed(`${FIRST_PAGE}?offset=1000`));
  });

  test("stops when there is no next page", () => {
    expect(Effect.runSync(samePowensOrigin(FIRST_PAGE, null))).toBeUndefined();
  });

  test("refuses a next page on another host", () => {
    expect(
      Exit.isFailure(nextPageOf("https://evil.test/2.0/transactions"))
    ).toBe(true);
  });
});
