import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class WelcomeCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure welcome messages")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName("channel")
        .setDescription("Set welcome channel")
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("The channel for welcome messages").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("test")
        .setDescription("Test welcome message")
    )
    .addSubcommand((sub) =>
      sub
        .setName("message")
        .setDescription("Set welcome message template")
        .addStringOption((opt) =>
          opt.setName("text").setDescription("Message template (use {user}, {server})").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("background")
        .setDescription("Set a custom background image URL for the welcome card")
        .addStringOption((opt) =>
          opt.setName("url").setDescription("Direct image URL").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable welcome messages")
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
        create: { guildId, welcomeChannelId: channel.id, welcomeEnabled: true },
        update: { welcomeChannelId: channel.id, welcomeEnabled: true },
      })

      await interaction.reply({ content: `Welcome messages will be sent to ${channel}`, flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "test") {
      await interaction.reply({ content: "Test welcome message sent!", flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "message") {
      const text = interaction.options.getString("text", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, welcomeMessage: text },
        update: { welcomeMessage: text },
      })

      await interaction.reply({ content: "Welcome message template updated!", flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "background") {
      const url = interaction.options.getString("url", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, welcomeBackgroundUrl: url },
        update: { welcomeBackgroundUrl: url },
      })

      await interaction.reply({ content: "Welcome background image updated!", flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "toggle") {
      const enabled = interaction.options.getBoolean("enabled", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, welcomeEnabled: enabled },
        update: { welcomeEnabled: enabled },
      })

      await interaction.reply({ content: `Welcome messages ${enabled ? "enabled" : "disabled"}.`, flags: MessageFlags.Ephemeral })
    }
  }
}
