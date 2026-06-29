import { ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from "discord.js"
import { onGuildMemberAdd } from "../events/guildMemberAdd.js"
import { onGuildMemberRemove } from "../events/guildMemberRemove.js"
import { onGuildCreate } from "../events/guildCreate.js"
import { Command } from "./command.js"

export class DebugCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("debug")
    .setDescription("Debug commands for testing")
    .addSubcommand((sub) =>
      sub
        .setName("trigger")
        .setDescription("Trigger an event for testing")
        .addStringOption((opt) =>
          opt
            .setName("event")
            .setDescription("Event to trigger")
            .setRequired(true)
            .addChoices(
              { name: "guildMemberAdd (welcome)", value: "guildMemberAdd" },
              { name: "guildMemberRemove (leave)", value: "guildMemberRemove" },
              { name: "guildCreate (bot joined)", value: "guildCreate" },
            )
        )
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()

    if (subcommand === "trigger") {
      const event = interaction.options.getString("event", true)

      if (!interaction.guild) {
        await interaction.reply({
          content: "This command must be used in a server.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      await interaction.reply({
        content: `Triggering \`${event}\`...`,
        flags: MessageFlags.Ephemeral,
      })

      try {
        if (event === "guildMemberAdd") {
          const member = interaction.member
          if (!member) throw new Error("No member")
          await onGuildMemberAdd(interaction.client, member as any)
          await interaction.editReply({
            content: `✅ \`guildMemberAdd\` triggered for ${interaction.user.tag}. Check the welcome channel.`,
          })
        } else if (event === "guildMemberRemove") {
          const member = interaction.member
          if (!member) throw new Error("No member")
          await onGuildMemberRemove(interaction.client, member as any)
          await interaction.editReply({
            content: `✅ \`guildMemberRemove\` triggered for ${interaction.user.tag}. Check the leave channel.`,
          })
        } else if (event === "guildCreate") {
          await onGuildCreate(interaction.guild)
          await interaction.editReply({
            content: `✅ \`guildCreate\` triggered. Check this channel for the welcome message.`,
          })
        }
      } catch (err) {
        await interaction.editReply({
          content: `❌ Event \`${event}\` failed: ${err}`,
        })
      }
    }
  }
}
