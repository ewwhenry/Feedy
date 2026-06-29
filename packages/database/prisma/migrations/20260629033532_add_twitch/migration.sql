-- AlterTable
ALTER TABLE "GuildConfig" ADD COLUMN     "twitchStreamerLimit" INTEGER NOT NULL DEFAULT 5;

-- CreateTable
CREATE TABLE "TwitchStreamer" (
    "id" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "streamerName" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "message" TEXT,
    "isLive" BOOLEAN NOT NULL DEFAULT false,
    "lastLiveAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TwitchStreamer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TwitchStreamer_guildId_streamerName_key" ON "TwitchStreamer"("guildId", "streamerName");

-- AddForeignKey
ALTER TABLE "TwitchStreamer" ADD CONSTRAINT "TwitchStreamer_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
