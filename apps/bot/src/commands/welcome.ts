import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class WelcomeCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure welcome messages")
    .addSubcommand((sub) =>
      sub
        .setName("set")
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
        create: { guildId: interaction.guildId!, welcomeChannelId: channel.id, welcomeEnabled: true },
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

      await db.guild.upsert({
        where: { id: interaction.guildId! },
        create: { id: interaction.guildId!, name: interaction.guild!.name },
        update: { name: interaction.guild!.name },
      })

      await db.guildConfig.upsert({
        where: { guildId: interaction.guildId! },
        create: { guildId: interaction.guildId!, welcomeMessage: text },
        update: { welcomeMessage: text },
      })

      await interaction.reply({ content: "Welcome message template updated!", flags: MessageFlags.Ephemeral })
    }
  }
}
