-- DropIndex
DROP INDEX "bank_connection_userId_idx";

-- DropIndex
DROP INDEX "bank_account_connectionId_idx";

-- DropIndex
DROP INDEX "holding_accountId_idx";

-- DropIndex
DROP INDEX "merchant_override_userId_idx";

-- DropIndex
DROP INDEX "excluded_merchant_userId_idx";

-- DropIndex
DROP INDEX "own_counterparty_userId_idx";

-- CreateIndex
CREATE INDEX "dashboard_conversationId_idx" ON "dashboard"("conversationId");

-- CreateIndex
CREATE INDEX "session_expiresAt_idx" ON "session"("expiresAt");

-- CreateIndex
CREATE INDEX "verification_expiresAt_idx" ON "verification"("expiresAt");

-- CreateIndex
CREATE INDEX "rate_limit_lastRequest_idx" ON "rate_limit"("lastRequest");
