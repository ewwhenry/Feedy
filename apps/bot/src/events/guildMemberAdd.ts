import { Client, GuildMember, EmbedBuilder } from "discord.js"
import { getDb } from "@feedy/database"
import { createDefaultWelcomeLayout } from "@feedy/shared"
import type { WelcomeLayout } from "@feedy/shared"
import { generateWelcomeImage } from "../services/welcomeImage.js"
import { trackInviteUsed } from "../services/inviteTracker.js"
import { log } from "../utils/logger.js"

export async function onGuildMemberAdd(client: Client, member: GuildMember) {
  const db = getDb()

  const config = await db.guildConfig.findUnique({
    where: { guildId: member.guild.id },
  })

  if (config?.welcomeEnabled && config.welcomeChannelId) {
    const channel = member.guild.channels.cache.get(config.welcomeChannelId)
    if (channel?.isTextBased()) {
      let message =
        config.welcomeMessage?.replace("{user}", member.toString()).replace("{server}", member.guild.name) ??
        `Welcome ${member.toString()} to ${member.guild.name}!`

      const inviterId = await trackInviteUsed(client, member.guild.id, member.id)
      if (inviterId) {
        message += `\n\nInvited by <@${inviterId}>`
      }

      try {
        let imageBuffer: Buffer | null = null

        if (member.user.avatarURL()) {
          let layout: WelcomeLayout
          if (config.welcomeLayout) {
            try {
              layout = JSON.parse(config.welcomeLayout)
            } catch {
              layout = createDefaultWelcomeLayout()
            }
          } else {
            layout = createDefaultWelcomeLayout()
            if (config.welcomeBackgroundUrl) {
              layout.background = { type: "image", imageUrl: config.welcomeBackgroundUrl }
            } else {
              layout.background = {
                type: "gradient",
                color: config.welcomeBackgroundColor,
                colorEnd: config.welcomeBackgroundColorEnd,
              }
            }
            const titleEl = layout.elements.find((e) => e.id === "title")
            if (titleEl) titleEl.color = config.welcomeTextColor
          }

          imageBuffer = await generateWelcomeImage({
            username: member.user.username,
            avatarUrl: member.user.avatarURL()!,
            guildName: member.guild.name,
            memberCount: member.guild.memberCount,
            layout,
          })
        }

        const embed = new EmbedBuilder()
          .setColor(0x5865f2)
          .setDescription(message)
          .setTimestamp()

        if (imageBuffer) {
          embed.setImage("attachment://welcome.png")
        }

        const files = imageBuffer ? [{ attachment: imageBuffer, name: "welcome.png" }] : []

        await channel.send({ embeds: [embed], files })
        log("info", `Welcome message sent to ${member.user.tag} in ${member.guild.name}`)
      } catch (err) {
        log("error", `Failed to send welcome for ${member.user.tag}`, { error: String(err) })
      }
    }
  }
}
