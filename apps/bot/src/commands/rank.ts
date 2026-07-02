import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, MessageFlags } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"
import { getRank, xpProgress } from "../services/leveling.js"

export class RankCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("rank")
    .setDescription("Check your or another user's rank")
    .addUserOption((opt) =>
      opt.setName("user").setDescription("The user to check").setRequired(false)
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const target = interaction.options.getUser("user") ?? interaction.user
    const guildId = interaction.guildId!

    const result = await getRank(guildId, target.id)

    if (!result) {
      await interaction.reply({
        content: target.id === interaction.user.id ? "You don't have any XP yet. Send some messages!" : `${target.username} doesn't have any XP yet.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    const progress = xpProgress(result.xp, result.level)
    const progressBar = createProgressBar(progress.current, progress.needed, 10)
    const db = getDb()
    const totalMembers = await db.guildMember.count({ where: { guildId } })

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: target.username, iconURL: target.displayAvatarURL() })
      .setTitle(`Level ${result.level}`)
      .addFields(
        { name: "XP", value: `${result.xp.toLocaleString()} total`, inline: true },
        { name: "Rank", value: `#${result.rank} / ${totalMembers}`, inline: true },
        { name: "Progress", value: `${progressBar} ${progress.current}/${progress.needed} XP` }
      )
      .setTimestamp()

    await interaction.reply({ embeds: [embed] })
  }
}

function createProgressBar(current: number, needed: number, bars: number): string {
  const ratio = needed > 0 ? Math.min(current / needed, 1) : 0
  const filled = Math.round(ratio * bars)
  const empty = bars - filled
  return "█".repeat(filled) + "░".repeat(empty)
}
