import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";

import { Effect, Option, Result } from "effect";

import {
  dictionaryFilePath,
  loadDictionary,
  lookupDictionary,
  switchDictionaryFile,
} from "./dictionary";
import {
  DICTIONARY_RELEASES_URL,
  isNewerManifest,
  updateDictionary,
} from "./dictionary-update";
import type { FetchResponse } from "./dictionary-update";

const ASSET_BASE = "https://example.test/assets";

const dictionaryBytes = gzipSync(
  `${JSON.stringify({
    aliases: [],
    category: "groceries",
    domains: [],
    id: "test/updated",
    name: "Updatemart",
    normalisedName: "updatemart",
    source: "curated",
  })}\n`
);

const manifestFor = (bytes: Buffer, version: string) =>
  JSON.stringify({
    sha256: createHash("sha256").update(bytes).digest("hex"),
    version,
  });

const serving =
  (assets: Record<string, Buffer | string>): FetchResponse =>
  (url) => {
    const releases = JSON.stringify([
      { assets: [], tag_name: "v1.0.0" },
      {
        assets: Object.keys(assets).map((name) => ({
          browser_download_url: `${ASSET_BASE}/${name}`,
          name,
        })),
        tag_name: "data-2027-01-04",
      },
    ]);

    const body =
      url === DICTIONARY_RELEASES_URL
        ? releases
        : assets[url.slice(ASSET_BASE.length + 1)];

    return Promise.resolve(
      body === undefined
        ? new Response(null, { status: 404 })
        : new Response(body)
    );
  };

describe("updateDictionary", () => {
  const original = dictionaryFilePath();
  let storeDir = "";

  beforeAll(async () => {
    storeDir = await mkdtemp(path.join(tmpdir(), "dictionary-update-"));
  });

  afterAll(async () => {
    await switchDictionaryFile(original);
    await rm(storeDir, { force: true, recursive: true });
  });

  it("refuses a dictionary that does not match its manifest", async () => {
    const outcome = await Effect.runPromise(
      updateDictionary(
        serving({
          "manifest.json": manifestFor(Buffer.from("other"), "9999"),
          "merchants.jsonl.gz": dictionaryBytes,
        }),
        storeDir
      ).pipe(Effect.result)
    );

    expect(Result.isFailure(outcome)).toBe(true);
    expect(dictionaryFilePath()).toBe(original);
  });

  it("swaps a newer dictionary into the running process", async () => {
    const assets = {
      "manifest.json": manifestFor(dictionaryBytes, "9999-01-01T00:00:00Z"),
      "merchants.jsonl.gz": dictionaryBytes,
    };

    const first = await Effect.runPromise(
      updateDictionary(serving(assets), storeDir)
    );

    await loadDictionary([]);

    expect(first.kind).toBe("updated");
    expect(dictionaryFilePath().startsWith(storeDir)).toBe(true);
    expect(await lookupDictionary("updatemart")).toEqual({
      category: "groceries",
      name: "Updatemart",
    });

    const second = await Effect.runPromise(
      updateDictionary(serving(assets), storeDir)
    );

    expect(second.kind).toBe("current");
  });
});

describe("isNewerManifest", () => {
  const local = { sha256: "a", version: "2027-01-01T03:00:00Z" };

  it("takes any manifest when none ships with the image", () => {
    expect(isNewerManifest(local, Option.none())).toBe(true);
  });

  it("takes only a later version with other content", () => {
    expect(
      isNewerManifest(
        { sha256: "b", version: "2027-01-04T03:00:00Z" },
        Option.some(local)
      )
    ).toBe(true);

    expect(
      isNewerManifest(
        { sha256: "a", version: "2027-01-04T03:00:00Z" },
        Option.some(local)
      )
    ).toBe(false);

    expect(
      isNewerManifest(
        { sha256: "b", version: "2026-12-28T03:00:00Z" },
        Option.some(local)
      )
    ).toBe(false);
  });
});
