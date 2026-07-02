-- AlterTable
ALTER TABLE "GuildConfig" ADD COLUMN     "welcomeBackgroundColor" TEXT NOT NULL DEFAULT '#5865f2',
ADD COLUMN     "welcomeBackgroundColorEnd" TEXT NOT NULL DEFAULT '#4752c4',
ADD COLUMN     "welcomeTextColor" TEXT NOT NULL DEFAULT '#ffffff';
