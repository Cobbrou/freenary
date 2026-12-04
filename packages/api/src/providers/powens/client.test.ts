import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { Effect, Exit, Option, Result } from "effect";

import { collectTransactionPages, samePowensOrigin, send } from "./client";
import type { PowensRequestFailed } from "./client";

const pageAt =
  (nextOf: (url: string) => string | null, read: string[] = []) =>
  (url: string) => {
    read.push(url);
    const next = nextOf(url);

    return Effect.succeed({
      _links: { next: next ? { href: next } : null },
      transactions: [{ id: read.length }],
    });
  };

const detailOf = async <A>(effect: Effect.Effect<A, PowensRequestFailed>) =>
  Option.getOrUndefined(
    Result.getFailure(await Effect.runPromise(Effect.result(effect)))
  )?.reason;

describe("send", () => {
  let silent: ReturnType<typeof Bun.serve>;

  beforeAll(() => {
    silent = Bun.serve({
      fetch: () => Promise.withResolvers<Response>().promise,
      port: 0,
    });
  });

  afterAll(async () => {
    await silent.stop(true);
  });

  it("gives up on a server that never answers", async () => {
    expect(
      await detailOf(send("account", silent.url.href, {}, 50))
    ).toMatchObject({ kind: "unreachable" });
  });
});

describe("collectTransactionPages", () => {
  it("follows next page links to the end", async () => {
    const transactions = await Effect.runPromise(
      collectTransactionPages(
        "https://powens.test/1",
        pageAt((url) => (url.endsWith("/3") ? null : `${url.slice(0, -1)}3`))
      )
    );

    expect(transactions.map(({ id }) => id)).toEqual([1, 2]);
  });

  it("stops when a next page link repeats a page already read", async () => {
    const read: string[] = [];

    expect(
      await detailOf(
        collectTransactionPages(
          "https://powens.test/1",
          pageAt((url) => url, read)
        )
      )
    ).toEqual({
      detail: "the next page link repeats https://powens.test/1",
      kind: "undecodable",
    });

    expect(read).toEqual(["https://powens.test/1"]);
  });

  it("stops after the page limit", async () => {
    const read: string[] = [];

    expect(
      await detailOf(
        collectTransactionPages(
          "https://powens.test/1",
          pageAt((url) => `${url}1`, read),
          3
        )
      )
    ).toEqual({ detail: "more than 3 pages", kind: "undecodable" });

    expect(read).toHaveLength(3);
  });

  it("refuses a next page link on another host", async () => {
    const read: string[] = [];

    expect(
      await detailOf(
        collectTransactionPages(
          "https://powens.test/1",
          pageAt(() => "https://evil.test/2", read)
        )
      )
    ).toEqual({
      detail: "next page https://evil.test/2 is not on the Powens host",
      kind: "undecodable",
    });

    expect(read).toEqual(["https://powens.test/1"]);
  });
});

const FIRST_PAGE =
  "https://acme-sandbox.biapi.pro/2.0/users/me/accounts/1/transactions";

const nextPageOf = (href: string) =>
  Effect.runSyncExit(samePowensOrigin(FIRST_PAGE, href));

describe("samePowensOrigin", () => {
  it("follows a next page on the Powens host", () => {
    expect(nextPageOf(`${FIRST_PAGE}?offset=1000`)).toEqual(
      Exit.succeed(`${FIRST_PAGE}?offset=1000`)
    );
  });

  it("resolves a relative next page against the Powens host", () => {
    expect(
      nextPageOf("/2.0/users/me/accounts/1/transactions?offset=1000")
    ).toEqual(Exit.succeed(`${FIRST_PAGE}?offset=1000`));
  });

  it("stops when there is no next page", () => {
    expect(Effect.runSync(samePowensOrigin(FIRST_PAGE, null))).toBeUndefined();
  });

  it("refuses a next page on another host", () => {
    expect(
      Exit.isFailure(nextPageOf("https://evil.test/2.0/transactions"))
    ).toBe(true);
  });
});
