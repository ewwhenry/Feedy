export const WELCOME_DEFAULT_MESSAGE = "Welcome {user} to {server}!"
export const LEAVE_DEFAULT_MESSAGE = "{user} has left {server}."
export const INVITE_JOIN_MESSAGE = "{user} was invited by {inviter}"

export const WELCOME_BACKGROUND_WIDTH = 800
export const WELCOME_BACKGROUND_HEIGHT = 400

export const STORAGE_KEYS = {
  welcomeBackground: (guildId: string, fileId: string) =>
    `guilds/${guildId}/welcome/backgrounds/${fileId}`,
  leaveBackground: (guildId: string, fileId: string) =>
    `guilds/${guildId}/leave/backgrounds/${fileId}`,
  welcomeImage: (guildId: string, userId: string) =>
    `guilds/${guildId}/welcome/generated/${userId}.png`,
} as const
