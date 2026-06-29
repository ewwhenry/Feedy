import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class LeaveCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Configure leave messages")
    .addSubcommand((sub) =>
      sub
        .setName("set")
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

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const db = getDb()

    if (subcommand === "set") {
      const channel = interaction.options.getChannel("channel", true)

      await db.guild.upsert({
        where: { id: interaction.guildId! },
        create: { id: interaction.guildId!, name: interaction.guild!.name },
        update: { name: interaction.guild!.name },
      })

      await db.guildConfig.upsert({
        where: { guildId: interaction.guildId! },
        create: { guildId: interaction.guildId!, leaveChannelId: channel.id, leaveEnabled: true },
        update: { leaveChannelId: channel.id, leaveEnabled: true },
      })

      await interaction.reply({ content: `Leave messages will be sent to ${channel}`, flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "message") {
      const text = interaction.options.getString("text", true)

      await db.guild.upsert({
        where: { id: interaction.guildId! },
        create: { id: interaction.guildId!, name: interaction.guild!.name },
        update: { name: interaction.guild!.name },
      })

      await db.guildConfig.upsert({
        where: { guildId: interaction.guildId! },
        create: { guildId: interaction.guildId!, leaveMessage: text },
        update: { leaveMessage: text },
      })

      await interaction.reply({ content: "Leave message template updated!", flags: MessageFlags.Ephemeral })
    }
  }
}
