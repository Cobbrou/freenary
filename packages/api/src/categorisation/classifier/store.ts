import prisma from "@freenary/db";
import { Option } from "effect";
import { Temporal } from "temporal-polyfill";

import type { SpendingCategory } from "../../lib/taxonomy";
import { resolveCategorySlug, TAXONOMY_VERSION } from "../../lib/taxonomy";
import { dateFromInstant, instantFromDate } from "../../lib/temporal";
import type { TransactionClassifier } from "./types";

export interface CachedClassification {
  category: SpendingCategory | null;
  confidence: number | null;
  classifiedAt: Temporal.Instant;
}

export interface ClassificationRecord {
  classifier: Pick<TransactionClassifier, "provider" | "model">;
  category: SpendingCategory | null;
  confidence: number | null;
  answeredBy: string | null;
}

export interface ClassificationStore {
  failedAt: Map<string, number>;
  find: (signature: string) => Promise<CachedClassification | null>;
  save: (signature: string, record: ClassificationRecord) => Promise<void>;
}

const findClassification = async (
  signature: string
): Promise<CachedClassification | null> => {
  const stored = await prisma.merchantClassification
    .findUnique({ where: { signature } })
    .then(Option.fromNullishOr)
    .catch(Option.none);

  return Option.match(stored, {
    onNone: () => null,
    onSome: (row) => {
      const category = row.category ? resolveCategorySlug(row.category) : null;

      if (row.category && !category) {
        return null;
      }

      return {
        category,
        classifiedAt: instantFromDate(row.classifiedAt),
        confidence: row.confidence,
      };
    },
  });
};

const saveClassification = async (
  signature: string,
  record: ClassificationRecord
): Promise<void> => {
  const row = {
    answeredBy: record.answeredBy,
    category: record.category,
    classifiedAt: dateFromInstant(Temporal.Now.instant()),
    confidence: record.confidence,
    model: record.classifier.model,
    provider: record.classifier.provider,
    taxonomyVersion: TAXONOMY_VERSION,
  };

  await prisma.merchantClassification
    .upsert({
      create: { ...row, signature },
      update: row,
      where: { signature },
    })
    .then(Option.some)
    .catch(Option.none);
};

export const FAILURE_RETRY_AFTER_MS = 60 * 60 * 1000;
export const MAX_FAILED_SIGNATURES = 10_000;

interface BoundedFailureMapOptions {
  maxEntries?: number;
  now?: () => number;
  ttlMs?: number;
}

export class BoundedFailureMap extends Map<string, number> {
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly ttlMs: number;

  constructor(options: BoundedFailureMapOptions = {}) {
    super();
    this.maxEntries = options.maxEntries ?? MAX_FAILED_SIGNATURES;
    this.now = options.now ?? Date.now;
    this.ttlMs = options.ttlMs ?? FAILURE_RETRY_AFTER_MS;
  }

  private pruneExpired(currentTime: number): void {
    for (const [entryKey, recordedAt] of super.entries()) {
      if (currentTime - recordedAt >= this.ttlMs) {
        super.delete(entryKey);
      }
    }
  }

  private pruneLeadingExpired(currentTime: number): void {
    for (const [entryKey, recordedAt] of super.entries()) {
      if (currentTime - recordedAt < this.ttlMs) {
        break;
      }

      super.delete(entryKey);
    }
  }

  override get(key: string): number | undefined {
    const recordedAt = super.get(key);

    if (recordedAt === undefined) {
      return undefined;
    }

    if (this.now() - recordedAt >= this.ttlMs) {
      super.delete(key);

      return undefined;
    }

    return recordedAt;
  }

  override set(key: string, timestamp: number): this {
    const currentTime = this.now();

    super.delete(key);
    this.pruneLeadingExpired(currentTime);

    if (super.size >= this.maxEntries) {
      this.pruneExpired(currentTime);
    }

    while (super.size >= this.maxEntries) {
      const oldest = super.keys().next();

      if (oldest.done) {
        break;
      }

      super.delete(oldest.value);
    }

    return super.set(key, timestamp);
  }
}

export const prismaClassificationStore: ClassificationStore = {
  failedAt: new BoundedFailureMap(),
  find: findClassification,
  save: saveClassification,
};
