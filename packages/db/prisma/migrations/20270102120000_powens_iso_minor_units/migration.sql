-- Powens amounts used to be scaled with the precision Powens reports, which is
-- 2 for currencies whose ISO 4217 minor unit is 0 (VND, KRW, JPY...). Every
-- other reader converts minor units with the ISO 4217 digits, so these rows
-- were 100 times too large. Bring them back to the ISO 4217 minor unit.
-- Rollback: multiply the same columns of the same rows by 100.

CREATE TEMPORARY TABLE "zero_decimal_currency" ("code" TEXT PRIMARY KEY);

INSERT INTO "zero_decimal_currency" ("code") VALUES
  ('BIF'), ('BYR'), ('CLP'), ('DJF'), ('GNF'), ('ISK'), ('JPY'), ('KMF'),
  ('KRW'), ('PYG'), ('RWF'), ('UGX'), ('UYI'), ('VND'), ('VUV'), ('XAF'),
  ('XOF'), ('XPF');

CREATE TEMPORARY TABLE "powens_account" AS
SELECT a."id"
FROM "bank_account" a
JOIN "bank_connection" c ON c."id" = a."connectionId"
WHERE c."provider" = 'powens';

UPDATE "transaction" t
SET "amount" = ROUND(t."amount" / 100.0)::BIGINT
FROM "powens_account" a
WHERE t."accountId" = a."id"
  AND t."currency" IN (SELECT "code" FROM "zero_decimal_currency");

UPDATE "bank_account" b
SET "balanceMinor" = ROUND(b."balanceMinor" / 100.0)::BIGINT
FROM "powens_account" a
WHERE b."id" = a."id"
  AND b."currency" IN (SELECT "code" FROM "zero_decimal_currency");

UPDATE "account_balance" b
SET "balanceMinor" = ROUND(b."balanceMinor" / 100.0)::BIGINT
FROM "powens_account" a
WHERE b."accountId" = a."id"
  AND b."currency" IN (SELECT "code" FROM "zero_decimal_currency");

UPDATE "holding" h
SET
  "valuationMinor" = ROUND(h."valuationMinor" / 100.0)::BIGINT,
  "unrealisedGainMinor" = ROUND(h."unrealisedGainMinor" / 100.0)::BIGINT
FROM "powens_account" a
WHERE h."accountId" = a."id"
  AND h."currency" IN (SELECT "code" FROM "zero_decimal_currency");

DROP TABLE "powens_account";

DROP TABLE "zero_decimal_currency";
