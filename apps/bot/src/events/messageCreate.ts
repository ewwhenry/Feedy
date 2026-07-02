import { Client, Events, Message, TextChannel } from "discord.js"
import { getDb } from "@feedy/database"
import { awardXp, checkAndApplyRewards } from "../services/leveling.js"
import { log } from "../utils/logger.js"

export function registerMessageXp(client: Client) {
  client.on(Events.MessageCreate, async (message: Message) => {
    if (message.author.bot || !message.guild) return
    if (message.content.startsWith("!")) return

    try {
      const db = getDb()
      const config = await db.guildConfig.findUnique({
        where: { guildId: message.guild.id },
      })

      if (config && !config.levelingEnabled) return

      const result = await awardXp(message.guild.id, message.author.id)

      if (result.leveledUp) {
        const roleIds = await checkAndApplyRewards(message.guild.id, message.author.id, result.level)

        for (const roleId of roleIds) {
          const role = message.guild.roles.cache.get(roleId)
          if (role && message.member) {
            await message.member.roles.add(role).catch(() => {})
          }
        }

        let levelUpMsg = config?.levelUpMessage?.replace("{user}", message.author.toString()).replace("{level}", String(result.level)) ?? `GG ${message.author}, you reached level ${result.level}!`

        if (config?.levelUpChannelId) {
          const channel = message.guild.channels.cache.get(config.levelUpChannelId)
          if (channel?.isTextBased()) {
            await (channel as TextChannel).send(levelUpMsg).catch(() => {})
          }
        } else {
          await (message.channel as TextChannel).send(levelUpMsg).catch(() => {})
        }

        log("info", `${message.author.tag} leveled up to ${result.level} in ${message.guild.name}`)
      }
    } catch (err) {
      log("error", "Failed to award XP", { error: String(err) })
    }
  })
}
