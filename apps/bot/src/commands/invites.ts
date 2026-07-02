import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"

export class InvitesCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("invites")
    .setDescription("Invite tracking commands")
    .addSubcommand((sub) =>
      sub
        .setName("leaderboard")
        .setDescription("Show invite leaderboard")
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const db = getDb()

    const invites = await db.invite.findMany({
      where: { guildId: interaction.guildId! },
      orderBy: { useCount: "desc" },
      take: 10,
    })

    if (invites.length === 0) {
      await interaction.reply({ content: "No invites tracked yet.", flags: MessageFlags.Ephemeral })
      return
    }

    const lines = invites.map(
      (inv, i) => `${i + 1}. <@${inv.inviterId}> — **${inv.useCount}** invites (code: \`${inv.code}\`)`
    )

    await interaction.reply({ content: `**Invite Leaderboard**\n${lines.join("\n")}` })
  }
}
