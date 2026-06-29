import { Client, EmbedBuilder } from "discord.js"
import { getDb } from "@feedy/database"
import { InstagramService } from "./instagram.js"
import { log } from "../utils/logger.js"

export class SocialFeedService {
  private client: Client
  private instagram: InstagramService | null = null
  private intervalId: ReturnType<typeof setInterval> | null = null

  constructor(client: Client) {
    this.client = client
    this.instagram = new InstagramService()
  }

  start() {
    this.poll()
    this.intervalId = setInterval(() => this.poll(), 5 * 60 * 1000)
    log("info", "Social feed polling started (interval: 5 min)")
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private async poll() {
    const db = getDb()
    const feeds = await db.socialFeed.findMany()

    if (feeds.length > 0) {
      console.log(`[SOCIAL] Polling ${feeds.length} feeds`)
    }

    for (const feed of feeds) {
      try {
        if (feed.platform === "instagram") {
          await this.pollInstagram(feed)
        }
      } catch (err) {
        log("error", `Failed to poll feed @${feed.accountHandle} (${feed.platform})`, { error: String(err) })
      }
    }
  }

  private async pollInstagram(feed: { id: string; accountHandle: string; channelId: string; lastPostId: string | null }) {
    if (!this.instagram) return

    console.log(`[SOCIAL] Checking Instagram @${feed.accountHandle} (lastPostId: ${feed.lastPostId ?? "none"})`)
    const posts = await this.instagram.getUserPosts(feed.accountHandle, feed.lastPostId ?? undefined)
    if (posts.length === 0) return

    const channel = this.client.channels.cache.get(feed.channelId)
    if (!channel?.isTextBased() || channel.isDMBased()) return

    const user = this.instagram.getUserInfo(feed.accountHandle)

    for (const post of posts) {
      const embed = new EmbedBuilder()
        .setAuthor({
          name: `@${user.username}`,
          url: `https://www.instagram.com/${user.username}/`,
        })
        .setDescription(post.caption.length > 200 ? post.caption.slice(0, 200) + "…" : post.caption)
        .setColor(0xe4405f)
        .setImage(post.imageUrl)
        .setFooter({ text: `Instagram · ❤ ${post.likes}  💬 ${post.comments}` })
        .setTimestamp(new Date(post.timestamp))
        .setURL(`https://www.instagram.com/p/${post.shortcode}/`)

      await channel.send({ embeds: [embed] })
    }

    const db = getDb()
    await db.socialFeed.update({
      where: { id: feed.id },
      data: { lastPostId: posts[0].id, lastFetchedAt: new Date() },
    })

    log("info", `Posted ${posts.length} posts from @${feed.accountHandle}`)
  }
}
