-- AlterTable
ALTER TABLE "GuildConfig" ADD COLUMN     "githubTrackerLimit" INTEGER NOT NULL DEFAULT 5;

-- CreateTable
CREATE TABLE "GitHubTracker" (
    "id" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "eventTypes" TEXT[],
    "message" TEXT,
    "lastEventId" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitHubTracker_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GitHubTracker_guildId_username_key" ON "GitHubTracker"("guildId", "username");

-- AddForeignKey
ALTER TABLE "GitHubTracker" ADD CONSTRAINT "GitHubTracker_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
