import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

const DEFAULT_LIMIT = 5

export class TwitchCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("twitch")
    .setDescription("Manage Twitch stream notifications")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a Twitch streamer to monitor")
        .addStringOption((opt) =>
          opt.setName("streamer").setDescription("Twitch username").setRequired(true)
        )
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("Channel to notify in").setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("message")
            .setDescription("Custom message (use {streamer}, {url}, {game}, {title})")
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a Twitch streamer")
        .addStringOption((opt) =>
          opt.setName("streamer").setDescription("Twitch username").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List monitored Twitch streamers")
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const db = getDb()

    if (subcommand === "add") {
      const streamer = interaction.options.getString("streamer", true).toLowerCase()
      const channel = interaction.options.getChannel("channel", true)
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

      const limit = config.twitchStreamerLimit ?? DEFAULT_LIMIT
      const count = await db.twitchStreamer.count({
        where: { guildId: interaction.guildId! },
      })

      if (count >= limit) {
        await interaction.reply({
          content: `You've reached the limit of ${limit} Twitch streamers.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const existing = await db.twitchStreamer.findUnique({
        where: { guildId_streamerName: { guildId: interaction.guildId!, streamerName: streamer } },
      })

      if (existing) {
        await interaction.reply({
          content: `@${streamer} is already being monitored. Remove it first to re-add.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      await db.twitchStreamer.create({
        data: {
          guildId: interaction.guildId!,
          streamerName: streamer,
          channelId: channel.id,
          message,
        },
      })

      await interaction.reply({
        content: `Now monitoring @${streamer} — live notifications will be sent to ${channel}${message ? ` with your custom message` : ""}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "remove") {
      const streamer = interaction.options.getString("streamer", true).toLowerCase()

      const existing = await db.twitchStreamer.findUnique({
        where: { guildId_streamerName: { guildId: interaction.guildId!, streamerName: streamer } },
      })

      if (!existing) {
        await interaction.reply({
          content: `@${streamer} is not being monitored.`,
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      await db.twitchStreamer.delete({ where: { id: existing.id } })

      await interaction.reply({
        content: `Stopped monitoring @${streamer}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "list") {
      const streamers = await db.twitchStreamer.findMany({
        where: { guildId: interaction.guildId! },
        orderBy: { streamerName: "asc" },
      })

      if (streamers.length === 0) {
        await interaction.reply({
          content: "No Twitch streamers configured.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const config = await db.guildConfig.findUnique({
        where: { guildId: interaction.guildId! },
      })
      const limit = config?.twitchStreamerLimit ?? DEFAULT_LIMIT

      const lines = streamers.map(
        (s) =>
          `• @${s.streamerName} → <#${s.channelId}> ${s.isLive ? "🔴 LIVE" : "⭕ offline"}`,
      )

      await interaction.reply({
        content: `**Twitch Streamers** (${streamers.length}/${limit})\n${lines.join("\n")}`,
        flags: MessageFlags.Ephemeral,
      })
    }
  }
}
