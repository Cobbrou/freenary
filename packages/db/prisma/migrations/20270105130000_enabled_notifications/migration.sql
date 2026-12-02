-- AlterTable
ALTER TABLE "user" ADD COLUMN     "enabledNotifications" TEXT[] DEFAULT ARRAY[]::TEXT[];
