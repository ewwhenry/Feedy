import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class SocialCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("social")
    .setDescription("Manage social media feeds")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a social media feed")
        .addStringOption((opt) =>
          opt
            .setName("platform")
            .setDescription("Platform")
            .setRequired(true)
            .addChoices(
              { name: "Instagram", value: "instagram" },
            )
        )
        .addStringOption((opt) =>
          opt.setName("handle").setDescription("Username (without @)").setRequired(true)
        )
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("Channel to post to").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a social feed")
        .addStringOption((opt) =>
          opt.setName("handle").setDescription("Username to remove").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List configured social feeds")
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const db = getDb()

    if (subcommand === "add") {
      const platform = interaction.options.getString("platform", true)
      const handle = interaction.options.getString("handle", true)
      const channel = interaction.options.getChannel("channel", true)

      await db.guild.upsert({
        where: { id: interaction.guildId! },
        create: { id: interaction.guildId!, name: interaction.guild!.name },
        update: { name: interaction.guild!.name },
      })

      await db.socialFeed.create({
        data: {
          guildId: interaction.guildId!,
          platform,
          accountHandle: handle,
          channelId: channel.id,
        },
      })

      await interaction.reply({
        content: `Now tracking @${handle} on ${platform} — new posts will be sent to ${channel}`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "remove") {
      const handle = interaction.options.getString("handle", true)

      await db.socialFeed.deleteMany({
        where: { guildId: interaction.guildId!, accountHandle: handle },
      })

      await interaction.reply({ content: `Stopped tracking @${handle}`, flags: MessageFlags.Ephemeral })
      return
    }

    if (subcommand === "list") {
      const feeds = await db.socialFeed.findMany({
        where: { guildId: interaction.guildId! },
      })

      if (feeds.length === 0) {
        await interaction.reply({ content: "No social feeds configured.", flags: MessageFlags.Ephemeral })
        return
      }

      const lines = feeds.map(
        (f) => `• @${f.accountHandle} → <#${f.channelId}> (${f.platform})`
      )

      await interaction.reply({ content: `**Configured Social Feeds**\n${lines.join("\n")}` })
    }
  }
}
