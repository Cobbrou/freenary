import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { Cause, Data, Effect, Option, Schedule, Schema } from "effect";

import { dictionaryFilePath, switchDictionaryFile } from "./dictionary";
import { isVerificationConfigured, verifySignature } from "./verify";

export const DICTIONARY_RELEASES_URL =
  "https://api.github.com/repos/suiramdev/freenary/releases?per_page=20";

const RELEASE_TAG_PREFIX = "data-";
const MANIFEST_NAME = "manifest.json";
const DICTIONARY_NAME = "merchants.jsonl.gz";
const SIGNATURE_NAME = `${DICTIONARY_NAME}.sig`;
const REQUEST_TIMEOUT_MS = 60_000;
const CHECK_INTERVAL = "24 hours";

const ManifestSchema = Schema.Struct({
  sha256: Schema.String,
  version: Schema.String,
});

export type DictionaryManifest = typeof ManifestSchema.Type;

const ReleasesSchema = Schema.Array(
  Schema.Struct({
    assets: Schema.Array(
      Schema.Struct({
        browser_download_url: Schema.String,
        name: Schema.String,
      })
    ),
    tag_name: Schema.String,
  })
);

export class DictionaryUpdateFailed extends Data.TaggedError(
  "DictionaryUpdateFailed"
)<{
  readonly detail: string;
}> {}

const failed = (cause: unknown): DictionaryUpdateFailed =>
  new DictionaryUpdateFailed({ detail: String(cause) });

export type FetchResponse = (
  url: string,
  init: RequestInit
) => Promise<Response>;

export type DictionaryUpdateOutcome =
  | { readonly kind: "current"; readonly version: string }
  | { readonly kind: "updated"; readonly version: string };

const fetchOk = (fetchResponse: FetchResponse, url: string) =>
  Effect.tryPromise({
    catch: failed,
    try: (signal) =>
      fetchResponse(url, {
        headers: { "User-Agent": "freenary-dictionary-update" },
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        ]),
      }),
  }).pipe(
    Effect.filterOrFail(
      (response) => response.ok,
      (response) =>
        new DictionaryUpdateFailed({
          detail: `${url} answered ${response.status}`,
        })
    )
  );

const fetchBytes = (fetchResponse: FetchResponse, url: string) =>
  fetchOk(fetchResponse, url).pipe(
    Effect.flatMap((response) =>
      Effect.tryPromise({
        catch: failed,
        try: async () => Buffer.from(await response.arrayBuffer()),
      })
    )
  );

const decodeManifest = (bytes: Buffer) =>
  Schema.decodeUnknownEffect(Schema.fromJsonString(ManifestSchema))(
    bytes.toString("utf-8")
  ).pipe(Effect.mapError(failed));

const decodeReleases = (bytes: Buffer) =>
  Schema.decodeUnknownEffect(Schema.fromJsonString(ReleasesSchema))(
    bytes.toString("utf-8")
  ).pipe(Effect.mapError(failed));

const localManifest = (dictionaryPath: string) =>
  Effect.tryPromise(() =>
    readFile(path.join(path.dirname(dictionaryPath), MANIFEST_NAME))
  ).pipe(
    Effect.flatMap((bytes) => decodeManifest(bytes)),
    Effect.option
  );

export const isNewerManifest = (
  remote: DictionaryManifest,
  local: Option.Option<DictionaryManifest>
): boolean =>
  Option.match(local, {
    onNone: () => true,
    onSome: (current) =>
      remote.sha256 !== current.sha256 && remote.version > current.version,
  });

const sha256 = (bytes: Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

export const updateDictionary = Effect.fn("dictionary.update")(
  function* updateDictionary(fetchResponse: FetchResponse, storeDir: string) {
    const releases = yield* fetchBytes(
      fetchResponse,
      DICTIONARY_RELEASES_URL
    ).pipe(Effect.flatMap((bytes) => decodeReleases(bytes)));

    const release = releases.find(
      (candidate) =>
        candidate.tag_name.startsWith(RELEASE_TAG_PREFIX) &&
        candidate.assets.some((asset) => asset.name === MANIFEST_NAME)
    );

    if (release === undefined) {
      return yield* new DictionaryUpdateFailed({
        detail: `no ${RELEASE_TAG_PREFIX}* release has a ${MANIFEST_NAME}`,
      });
    }

    const assetUrl = (name: string) =>
      Option.fromNullishOr(
        release.assets.find((asset) => asset.name === name)
      ).pipe(
        Option.map((asset) => asset.browser_download_url),
        Effect.fromOption,
        Effect.mapError(
          () =>
            new DictionaryUpdateFailed({
              detail: `release ${release.tag_name} has no ${name}`,
            })
        )
      );

    const manifestBytes = yield* fetchBytes(
      fetchResponse,
      yield* assetUrl(MANIFEST_NAME)
    );

    const manifest = yield* decodeManifest(manifestBytes);

    if (
      !isNewerManifest(manifest, yield* localManifest(dictionaryFilePath()))
    ) {
      return {
        kind: "current",
        version: manifest.version,
      } satisfies DictionaryUpdateOutcome;
    }

    const dictionary = yield* fetchBytes(
      fetchResponse,
      yield* assetUrl(DICTIONARY_NAME)
    );

    if (sha256(dictionary) !== manifest.sha256) {
      return yield* new DictionaryUpdateFailed({
        detail: `${DICTIONARY_NAME} of ${release.tag_name} does not match its manifest`,
      });
    }

    const signature = isVerificationConfigured()
      ? Option.some(
          yield* fetchBytes(fetchResponse, yield* assetUrl(SIGNATURE_NAME))
        )
      : Option.none<Buffer>();

    if (
      Option.isSome(signature) &&
      !verifySignature(dictionary, signature.value)
    ) {
      return yield* new DictionaryUpdateFailed({
        detail: `${SIGNATURE_NAME} of ${release.tag_name} does not match DICTIONARY_PUBLIC_KEY`,
      });
    }

    const versionDir = path.join(storeDir, sha256(manifestBytes));
    const dictionaryPath = path.join(versionDir, DICTIONARY_NAME);

    yield* Effect.tryPromise({
      catch: failed,
      try: async () => {
        await mkdir(versionDir, { recursive: true });
        await writeFile(dictionaryPath, dictionary);
        await writeFile(path.join(versionDir, MANIFEST_NAME), manifestBytes);

        if (Option.isSome(signature)) {
          await writeFile(`${dictionaryPath}.sig`, signature.value);
        }

        await switchDictionaryFile(dictionaryPath);
      },
    });

    return {
      kind: "updated",
      version: manifest.version,
    } satisfies DictionaryUpdateOutcome;
  }
);

const STORE_DIR = path.join(tmpdir(), "freenary-dictionary");

const updateQuietly = updateDictionary(fetch, STORE_DIR).pipe(
  Effect.tap((outcome) =>
    Effect.sync(() => {
      if (outcome.kind === "updated") {
        console.log(
          `[categorisation] Merchant dictionary updated to ${outcome.version}`
        );
      }
    })
  ),
  Effect.catchCause((cause) =>
    Effect.sync(() => {
      console.warn(
        `[categorisation] The merchant dictionary could not be updated, and the check runs again in ${CHECK_INTERVAL}: ${Cause.pretty(cause)}`
      );
    })
  )
);

export const createDictionaryUpdates = (enabled: boolean) => ({
  start: () => {
    if (enabled) {
      Effect.runFork(
        updateQuietly.pipe(Effect.repeat(Schedule.spaced(CHECK_INTERVAL)))
      );
    }
  },
});
