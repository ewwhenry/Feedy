import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

const EVENT_TYPES = [
  "PushEvent",
  "WatchEvent",
  "IssuesEvent",
  "IssueCommentEvent",
  "PullRequestEvent",
  "PullRequestReviewEvent",
  "CreateEvent",
  "DeleteEvent",
  "ForkEvent",
  "ReleaseEvent",
]

export class GitHubCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("github")
    .setDescription("Manage GitHub user tracking")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Track a GitHub user's public activity")
        .addStringOption((opt) =>
          opt.setName("username").setDescription("GitHub username").setRequired(true)
        )
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("Channel to post events in").setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("events")
            .setDescription("Event types to track (comma-separated) or 'all'")
        )
        .addStringOption((opt) =>
          opt
            .setName("message")
            .setDescription("Custom message prefix (use {user}, {repo}, {type})")
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Stop tracking a GitHub user")
        .addStringOption((opt) =>
          opt.setName("username").setDescription("GitHub username").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List tracked GitHub users")
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const db = getDb()

    if (subcommand === "add") {
      const username = interaction.options.getString("username", true).toLowerCase()
      const channel = interaction.options.getChannel("channel", true)
      const eventsRaw = interaction.options.getString("events")
      const message = interaction.options.getString("message")

      await db.guild.upsert({
        where: { id: interaction.guildId! },
        create: { id: interaction.guildId!, name: interaction.guild!.name },
        update: { name: interaction.guild!.name },
      })

      const config = await db.guildConfig.upsert({
        where: { guildId: interaction.guildId! },
        create: { guildId: interaction.guildId! },
        update: {},
      })

      const limit = config.githubTrackerLimit ?? 5
      const count = await db.gitHubTracker.count({
        where: { guildId: interaction.guildId! },
      })

      if (count >= limit) {
        await interaction.reply({
          content: `You've reached the limit of ${limit} tracked GitHub users.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const existing = await db.gitHubTracker.findUnique({
        where: { guildId_username: { guildId: interaction.guildId!, username } },
      })

      if (existing) {
        await interaction.reply({
          content: `@${username} is already being tracked. Remove it first to re-add.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      let eventTypes: string[] = []
      if (eventsRaw && eventsRaw.toLowerCase() !== "all") {
        eventTypes = eventsRaw
          .split(",")
          .map((s) => s.trim())
          .filter((s) => EVENT_TYPES.includes(s))
      }

      await db.gitHubTracker.create({
        data: {
          guildId: interaction.guildId!,
          username,
          channelId: channel.id,
          eventTypes,
          message,
        },
      })

      await interaction.reply({
        content:
          `Now tracking @${username}'s GitHub activity → ${channel}` +
          (eventTypes.length > 0 ? ` (filtered: ${eventTypes.join(", ")})` : " (all event types)"),
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "remove") {
      const username = interaction.options.getString("username", true).toLowerCase()

      const existing = await db.gitHubTracker.findUnique({
        where: { guildId_username: { guildId: interaction.guildId!, username } },
      })

      if (!existing) {
        await interaction.reply({
          content: `@${username} is not being tracked.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      await db.gitHubTracker.delete({ where: { id: existing.id } })

      await interaction.reply({
        content: `Stopped tracking @${username}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "list") {
      const trackers = await db.gitHubTracker.findMany({
        where: { guildId: interaction.guildId! },
        orderBy: { username: "asc" },
      })

      if (trackers.length === 0) {
        await interaction.reply({
          content: "No GitHub users tracked.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const config = await db.guildConfig.findUnique({
        where: { guildId: interaction.guildId! },
      })
      const limit = config?.githubTrackerLimit ?? 5

      const lines = trackers.map((t) => {
        const types = t.eventTypes.length > 0 ? ` (${t.eventTypes.join(", ")})` : " (all events)"
        return `• @${t.username} → <#${t.channelId}>${types}`
      })

      await interaction.reply({
        content: `**Tracked GitHub Users** (${trackers.length}/${limit})\n${lines.join("\n")}`,
        flags: MessageFlags.Ephemeral,
      })
    }
  }
}
