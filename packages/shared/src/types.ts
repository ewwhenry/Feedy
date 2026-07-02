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
  welcomeBackgroundColor: string
  welcomeBackgroundColorEnd: string
  welcomeTextColor: string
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

export interface WelcomeLayoutElement {
  id: string
  type: "text" | "avatar" | "shape"
  x: number
  y: number
  text?: string
  fontSize?: number
  color?: string
  align?: "left" | "center" | "right"
  bold?: boolean
  size?: number
  borderRadius?: number
  shapeType?: "rect" | "circle"
  width?: number
  height?: number
  bgColor?: string
}

export interface WelcomeLayout {
  background: {
    type: "gradient" | "solid" | "image"
    color?: string
    colorEnd?: string
    imageUrl?: string
  }
  elements: WelcomeLayoutElement[]
}

export function createDefaultWelcomeLayout(): WelcomeLayout {
  return {
    background: { type: "gradient", color: "#5865f2", colorEnd: "#4752c4" },
    elements: [
      {
        id: "avatar",
        type: "avatar",
        x: 50,
        y: 22,
        size: 120,
        borderRadius: 60,
      },
      {
        id: "title",
        type: "text",
        x: 50,
        y: 58,
        text: "Welcome, {username}!",
        fontSize: 32,
        color: "#ffffff",
        align: "center",
        bold: true,
      },
      {
        id: "subtitle",
        type: "text",
        x: 50,
        y: 70,
        text: "You are member #{memberCount} of",
        fontSize: 18,
        color: "#e0e0e0",
        align: "center",
      },
      {
        id: "guild",
        type: "text",
        x: 50,
        y: 78,
        text: "{guildName}",
        fontSize: 22,
        color: "#ffffff",
        align: "center",
        bold: true,
      },
    ],
  }
}

export type WelcomeLayoutElementConfig = WelcomeLayoutElement & { id: string }

export interface WelcomeImageData {
  username: string
  avatarUrl: string
  guildName: string
  memberCount: number
  layout: WelcomeLayout
}

export function resolveLayoutTemplate(text: string, data: WelcomeImageData): string {
  return text
    .replace(/{username}/g, data.username)
    .replace(/{guildName}/g, data.guildName)
    .replace(/{memberCount}/g, String(data.memberCount))
}
