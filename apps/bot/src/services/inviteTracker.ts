import { Client, Collection, Invite } from "discord.js"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

const inviteCache = new Map<string, Collection<string, Invite>>()

export async function cacheGuildInvites(client: Client, guildId: string) {
  const guild = client.guilds.cache.get(guildId)
  if (!guild) return

  try {
    const invites = await guild.invites.fetch()
    inviteCache.set(guildId, invites)
    log("info", `Cached ${invites.size} invites for guild ${guild.name}`)
  } catch (err) {
    log("error", `Failed to cache invites for guild ${guildId}`, { error: String(err) })
  }
}

export async function trackInviteUsed(client: Client, guildId: string, userId: string) {
  const cached = inviteCache.get(guildId)
  if (!cached) {
    await cacheGuildInvites(client, guildId)
    return
  }

  const guild = client.guilds.cache.get(guildId)
  if (!guild) return

  try {
    const currentInvites = await guild.invites.fetch()
    const db = getDb()

    for (const [, cachedInvite] of cached) {
      const current = currentInvites.get(cachedInvite.code)
      const oldUses = cachedInvite.uses ?? 0
      const newUses = current?.uses ?? 0

      if (newUses > oldUses) {
        const inviterId = cachedInvite.inviter?.id

        if (inviterId) {
          await db.guild.upsert({
            where: { id: guildId },
            create: { id: guildId, name: guild.name },
            update: {},
          })

          const inviteRecord = await db.invite.upsert({
            where: {
              guildId_code: { guildId, code: cachedInvite.code },
            },
            create: {
              guildId,
              code: cachedInvite.code,
              inviterId,
              useCount: newUses,
            },
            update: {
              useCount: newUses,
            },
          })

          await db.inviteUse.create({
            data: {
              inviteId: inviteRecord.id,
              userId,
            },
          })

          log("info", `User ${userId} joined via invite ${cachedInvite.code} from ${inviterId}`)

          inviteCache.set(guildId, currentInvites)
          return inviterId
        }
      }
    }

    inviteCache.set(guildId, currentInvites)
  } catch (err) {
    log("error", `Failed to track invite for guild ${guildId}`, { error: String(err) })
  }

  return undefined
}
