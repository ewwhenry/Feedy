import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class LevelSettingsCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("levelsettings")
    .setDescription("Configure leveling system")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName("channel")
        .setDescription("Set level-up announcement channel")
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("The channel for level-up announcements").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("message")
        .setDescription("Set level-up message template (use {user} and {level})")
        .addStringOption((opt) =>
          opt.setName("text").setDescription("Message template").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable the leveling system")
        .addBooleanOption((opt) =>
          opt.setName("enabled").setDescription("Enable or disable").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("reset")
        .setDescription("Reset level-up channel to current channel (or clear message)")
        .addStringOption((opt) =>
          opt.setName("setting").setDescription("What to reset")
            .addChoices(
              { name: "channel", value: "channel" },
              { name: "message", value: "message" },
            )
            .setRequired(true)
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
        create: { guildId, levelUpChannelId: channel.id },
        update: { levelUpChannelId: channel.id },
      })

      await interaction.reply({
        content: `Level-up announcements will be sent to ${channel}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "message") {
      const text = interaction.options.getString("text", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, levelUpMessage: text },
        update: { levelUpMessage: text },
      })

      await interaction.reply({
        content: "Level-up message template updated. Use `{user}` for the member and `{level}` for the level number.",
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "toggle") {
      const enabled = interaction.options.getBoolean("enabled", true)

      await db.guildConfig.upsert({
        where: { guildId },
        create: { guildId, levelingEnabled: enabled },
        update: { levelingEnabled: enabled },
      })

      await interaction.reply({
        content: `Leveling system ${enabled ? "enabled" : "disabled"}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "reset") {
      const setting = interaction.options.getString("setting", true)

      if (setting === "channel") {
        await db.guildConfig.upsert({
          where: { guildId },
          create: { guildId, levelUpChannelId: null },
          update: { levelUpChannelId: null },
        })

        await interaction.reply({
          content: "Level-up channel cleared. Announcements will be sent in the user's current channel.",
          flags: MessageFlags.Ephemeral,
        })
      } else {
        await db.guildConfig.upsert({
          where: { guildId },
          create: { guildId, levelUpMessage: null },
          update: { levelUpMessage: null },
        })

        await interaction.reply({
          content: "Level-up message reset to default.",
          flags: MessageFlags.Ephemeral,
        })
      }
    }
  }
}
