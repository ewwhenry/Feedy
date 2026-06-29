import { Client, EmbedBuilder } from "discord.js"
import { env } from "@feedy/shared"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

interface TwitchUser {
  id: string
  login: string
  display_name: string
  profile_image_url: string
}

interface TwitchStream {
  user_id: string
  user_login: string
  user_name: string
  game_name: string
  title: string
  viewer_count: number
  started_at: string
  thumbnail_url: string
}

export class TwitchService {
  private client: Client
  private intervalId: ReturnType<typeof setInterval> | null = null
  private accessToken: string | null = null
  private tokenExpiresAt = 0

  constructor(client: Client) {
    this.client = client
  }

  start() {
    this.poll()
    this.intervalId = setInterval(() => this.poll(), 2 * 60 * 1000)
    log("info", "Twitch polling started (interval: 2 min)")
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private async ensureToken() {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) return

    const resp = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: env.TWITCH_CLIENT_ID,
        client_secret: env.TWITCH_CLIENT_SECRET,
        grant_type: "client_credentials",
      }),
    })

    if (!resp.ok) {
      throw new Error(`Failed to get Twitch app token: ${resp.status}`)
    }

    const data = (await resp.json()) as { access_token: string; expires_in: number }
    this.accessToken = data.access_token
    this.tokenExpiresAt = Date.now() + data.expires_in * 1000 - 60000
  }

  private async fetchUsers(logins: string[]): Promise<Map<string, TwitchUser>> {
    if (logins.length === 0) return new Map()

    const params = logins.map((l) => `login=${encodeURIComponent(l)}`).join("&")
    const resp = await fetch(`https://api.twitch.tv/helix/users?${params}`, {
      headers: this.authHeaders(),
    })

    if (!resp.ok) {
      log("error", `Twitch API users request failed: ${resp.status}`)
      return new Map()
    }

    const data = (await resp.json()) as { data: TwitchUser[] }
    const map = new Map<string, TwitchUser>()
    for (const u of data.data) {
      map.set(u.login.toLowerCase(), u)
    }
    return map
  }

  private async fetchStreams(userIds: string[]): Promise<Map<string, TwitchStream>> {
    if (userIds.length === 0) return new Map()

    const params = userIds.map((id) => `user_id=${id}`).join("&")
    const resp = await fetch(`https://api.twitch.tv/helix/streams?${params}`, {
      headers: this.authHeaders(),
    })

    if (!resp.ok) {
      log("error", `Twitch API streams request failed: ${resp.status}`)
      return new Map()
    }

    const data = (await resp.json()) as { data: TwitchStream[] }
    const map = new Map<string, TwitchStream>()
    for (const s of data.data) {
      map.set(s.user_id, s)
    }
    return map
  }

  private authHeaders(): Record<string, string> {
    return {
      "Client-ID": env.TWITCH_CLIENT_ID,
      Authorization: `Bearer ${this.accessToken}`,
    }
  }

  async poll() {
    try {
      await this.ensureToken()

      const db = getDb()
      const streamers = await db.twitchStreamer.findMany()

      if (streamers.length === 0) return

      const names = [...new Set(streamers.map((s) => s.streamerName.toLowerCase()))]
      const users = await this.fetchUsers(names)
      const userIds = [...users.values()].map((u) => u.id)
      const liveStreams = await this.fetchStreams(userIds)

      const streamerMap = new Map<string, { streamer: typeof streamers[0]; user: TwitchUser | undefined }>()
      for (const s of streamers) {
        const user = users.get(s.streamerName.toLowerCase())
        streamerMap.set(s.id, { streamer: s, user })
      }

      for (const { streamer, user } of streamerMap.values()) {
        try {
          if (!user) {
            if (!streamer.isLive) continue
            await db.twitchStreamer.update({
              where: { id: streamer.id },
              data: { isLive: false },
            })
            continue
          }

          const stream = liveStreams.get(user.id)

          if (stream && !streamer.isLive) {
            await this.sendLiveNotification(streamer, user, stream)
            await db.twitchStreamer.update({
              where: { id: streamer.id },
              data: { isLive: true, lastLiveAt: new Date() },
            })
          } else if (!stream && streamer.isLive) {
            await db.twitchStreamer.update({
              where: { id: streamer.id },
              data: { isLive: false },
            })
          }
        } catch (err) {
          log("error", `Twitch poll error for ${streamer.streamerName}`, { error: String(err) })
        }
      }
    } catch (err) {
      log("error", "Twitch poll failed", { error: String(err) })
    }
  }

  private async sendLiveNotification(
    streamer: { streamerName: string; channelId: string; message: string | null },
    user: TwitchUser,
    stream: TwitchStream,
  ) {
    const channel = this.client.channels.cache.get(streamer.channelId)
    if (!channel?.isTextBased() || channel.isDMBased()) return

    const url = `https://twitch.tv/${stream.user_login}`
    const thumbnail = stream.thumbnail_url
      .replace("{width}", "640")
      .replace("{height}", "360")

    const templateVars: Record<string, string> = {
      streamer: stream.user_name,
      url,
      game: stream.game_name,
      title: stream.title,
    }

    let content = streamer.message ?? "{streamer} is now live on Twitch!"
    for (const [key, val] of Object.entries(templateVars)) {
      content = content.replaceAll(`{${key}}`, val)
    }

    const embed = new EmbedBuilder()
      .setColor(0x9146ff)
      .setAuthor({
        name: stream.user_name,
        url,
        iconURL: user.profile_image_url,
      })
      .setTitle(stream.title)
      .setURL(url)
      .addFields(
        { name: "Game", value: stream.game_name, inline: true },
        { name: "Viewers", value: stream.viewer_count.toLocaleString(), inline: true },
      )
      .setImage(thumbnail)
      .setFooter({ text: "Twitch" })
      .setTimestamp(new Date(stream.started_at))

    await channel.send({ content, embeds: [embed] })
    log("info", `Sent Twitch live notification for ${stream.user_name}`)
  }
}
