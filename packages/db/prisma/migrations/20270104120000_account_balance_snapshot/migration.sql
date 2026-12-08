-- CreateTable
CREATE TABLE "account_balance_snapshot" (
    "accountId" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "balanceMinor" BIGINT NOT NULL,

    CONSTRAINT "account_balance_snapshot_pkey" PRIMARY KEY ("accountId","currency","day")
);

-- AddForeignKey
ALTER TABLE "account_balance_snapshot" ADD CONSTRAINT "account_balance_snapshot_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "bank_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
