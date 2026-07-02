import { EmbedBuilder } from "discord.js"
import type { Guild } from "discord.js"
import { log } from "../utils/logger.js"

export async function onGuildCreate(guild: Guild) {
  try {
    const channel = guild.systemChannel ?? guild.channels.cache.find((c) => c.isTextBased() && c.permissionsFor(guild.client.user!)?.has("SendMessages"))

    if (!channel?.isTextBased()) {
      log("warn", `Joined guild ${guild.name} but no suitable channel found to send welcome message`)
      return
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("Thanks for adding me!")
      .setDescription(
        "I help you manage your server with welcome messages, invite tracking, and social media feeds. Here's how to get started:"
      )
      .addFields(
        {
          name: "👋 Welcome & Leave Messages",
          value:
            "`/welcome set` — Set the welcome channel\n" +
            "`/welcome message` — Customize the welcome text\n" +
            "`/welcome test` — Preview the welcome message\n" +
            "`/leave set` — Set the leave channel\n" +
            "`/leave message` — Customize the leave text\n" +
            "Use `/debug trigger` to test them out!",
        },
        {
          name: "📊 Invite Tracking",
          value:
            "Invites are tracked automatically. Use `/invites leaderboard` to see who's inviting the most members.",
        },
        {
          name: "📱 Social Feeds",
          value:
            "`/social add` — Add an Instagram feed to a channel\n" +
            "`/social list` — See your configured feeds\n" +
            "`/social remove` — Remove a feed\n" +
            "`/recentposts` — Fetch recent posts or highlights on demand",
        },
        {
          name: "🔴 Twitch Notifications",
          value:
            "`/twitch add` — Add a streamer to monitor\n" +
            "`/twitch list` — See your monitored streamers\n" +
            "`/twitch remove` — Stop monitoring a streamer\n" +
            "The bot will auto-detect when they go live and notify the channel.",
        },
        {
          name: "🐙 GitHub Activity",
          value:
            "`/github add` — Track a GitHub user's public activity\n" +
            "`/github list` — See tracked users\n" +
            "`/github remove` — Stop tracking a user\n" +
            "Get notified about pushes, stars, issues, PRs, releases, and more.",
        },
        {
          name: "❓ Need Help?",
          value:
            "Use `/` in any channel to see all available commands. Each command has descriptions to guide you through the options.",
        }
      )
      .setFooter({ text: "Feedy Bot" })
      .setTimestamp()

    await channel.send({ embeds: [embed] })
    log("info", `Sent welcome message in guild ${guild.name}`)
  } catch (err) {
    log("error", `Failed to send welcome message in guild ${guild.name}`, { error: String(err) })
  }
}
