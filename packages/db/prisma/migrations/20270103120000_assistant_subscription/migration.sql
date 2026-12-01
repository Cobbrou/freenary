-- CreateEnum
CREATE TYPE "AssistantSubscriptionProvider" AS ENUM ('OPENAI', 'ANTHROPIC');

-- AlterTable
ALTER TABLE "instance_setup" ADD COLUMN     "agentHostId" TEXT;

-- CreateTable
CREATE TABLE "assistant_subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "AssistantSubscriptionProvider" NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "idToken" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "scopes" TEXT[],
    "accountSubject" TEXT,
    "accountEmail" TEXT,
    "clientId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assistant_subscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assistant_subscription_userId_provider_key" ON "assistant_subscription"("userId", "provider");

-- AddForeignKey
ALTER TABLE "assistant_subscription" ADD CONSTRAINT "assistant_subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

