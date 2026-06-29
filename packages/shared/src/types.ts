export type Platform = "instagram"

export interface GitHubTracker {
  id: string
  guildId: string
  username: string
  channelId: string
  eventTypes: string[]
  message: string | null
  isLive: boolean
}

export interface GuildConfig {
  guildId: string
  welcomeEnabled: boolean
  welcomeChannelId: string | null
  welcomeMessage: string | null
  welcomeBackgroundUrl: string | null
  leaveEnabled: boolean
  leaveChannelId: string | null
  leaveMessage: string | null
  leaveBackgroundUrl: string | null
}

export interface SocialFeed {
  id: string
  guildId: string
  platform: Platform
  accountHandle: string
  channelId: string
  lastFetchedAt: string | null
  lastPostId: string | null
}

export interface InviteStats {
  code: string
  inviterId: string
  inviterName: string
  useCount: number
}

export interface TwitchStreamer {
  id: string
  guildId: string
  streamerName: string
  channelId: string
  message: string | null
  isLive: boolean
  lastLiveAt: string | null
}

export interface WelcomeImageData {
  username: string
  avatarUrl: string
  guildName: string
  memberCount: number
}
