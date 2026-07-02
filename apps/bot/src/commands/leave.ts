import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class LeaveCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Configure leave messages")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName("channel")
        .setDescription("Set leave channel")
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("The channel for leave messages").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("message")
        .setDescription("Set leave message template")
        .addStringOption((opt) =>
          opt.setName("text").setDescription("Message template (use {user}, {server})").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable leave messages")
        .addBooleanOption((opt) =>
          opt.setName("enabled").setDescription("Enable or disable").setRequired(true)
        )
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const db = getDb()
    const guildId = interaction.guildId!

    await db.guild.upsert({
      where: { id: guildId },
      create: { id: guildId, name: interaction.guild!.name },
      update: { name: interaction.guild!.name },
    })

    if (subcommand === "channel") {
      const channel = interaction.options.getChannel("channel", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, leaveChannelId: channel.id, leaveEnabled: true },
        update: { leaveChannelId: channel.id, leaveEnabled: true },
      })

      await interaction.reply({ content: `Leave messages will be sent to ${channel}`, flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "message") {
      const text = interaction.options.getString("text", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, leaveMessage: text },
        update: { leaveMessage: text },
      })

      await interaction.reply({ content: "Leave message template updated!", flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "toggle") {
      const enabled = interaction.options.getBoolean("enabled", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, leaveEnabled: enabled },
        update: { leaveEnabled: enabled },
      })

      await interaction.reply({ content: `Leave messages ${enabled ? "enabled" : "disabled"}.`, flags: MessageFlags.Ephemeral })
    }
  }
}
