◇ injected env (0) from ..\..\apps\server\.env // tip: ◈ encrypted .env [www.dotenvx.com]
-- CreateTable
CREATE TABLE "savings_goal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetMinor" BIGINT NOT NULL,
    "targetDate" DATE,
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "savings_goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "savings_goal_account" (
    "goalId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,

    CONSTRAINT "savings_goal_account_pkey" PRIMARY KEY ("goalId","accountId")
);

-- CreateIndex
CREATE INDEX "savings_goal_userId_createdAt_idx" ON "savings_goal"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "savings_goal_account_accountId_idx" ON "savings_goal_account"("accountId");

-- AddForeignKey
ALTER TABLE "savings_goal" ADD CONSTRAINT "savings_goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_goal_account" ADD CONSTRAINT "savings_goal_account_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "savings_goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_goal_account" ADD CONSTRAINT "savings_goal_account_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "bank_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

