import { EmbedBuilder, GuildMember, PartialGuildMember } from "discord.js"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

export async function onGuildMemberRemove(_client: unknown, member: GuildMember | PartialGuildMember) {
  const db = getDb()

  const config = await db.guildConfig.findUnique({
    where: { guildId: member.guild.id },
  })

  if (!config?.leaveEnabled || !config.leaveChannelId) return

  const channel = member.guild.channels.cache.get(config.leaveChannelId)
  if (!channel?.isTextBased()) return

  const username = "user" in member ? member.user?.username ?? "Unknown" : "Unknown"
  const message =
    config.leaveMessage?.replace("{user}", username).replace("{server}", member.guild.name) ??
    `${username} has left ${member.guild.name}.`

  const embed = new EmbedBuilder()
    .setColor(0xed4245)
    .setDescription(message)
    .setTimestamp()

  try {
    await channel.send({ embeds: [embed] })
    log("info", `Leave message sent for ${username} in ${member.guild.name}`)
  } catch (err) {
    log("error", `Failed to send leave for ${username}`, { error: String(err) })
  }
}
