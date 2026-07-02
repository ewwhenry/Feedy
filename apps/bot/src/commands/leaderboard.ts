import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, MessageFlags } from "discord.js"
import { Command } from "./command.js"
import { getLeaderboard } from "../services/leveling.js"

export class LeaderboardCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Show the server XP leaderboard")

  async execute(interaction: ChatInputCommandInteraction) {
    const guildId = interaction.guildId!

    const entries = await getLeaderboard(guildId, 10)

    if (entries.length === 0) {
      await interaction.reply({
        content: "No XP data yet. Start chatting to earn XP!",
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    const lines: string[] = []
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]
      const member = await interaction.guild!.members.fetch(entry.userId).catch(() => null)
      const name = member?.displayName ?? entry.userId
      lines.push(`**${i + 1}.** ${name} — Level ${entry.level} (${entry.xp.toLocaleString()} XP)`)
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🏆 Leaderboard — ${interaction.guild!.name}`)
      .setDescription(lines.join("\n"))
      .setTimestamp()

    await interaction.reply({ embeds: [embed] })
  }
}
