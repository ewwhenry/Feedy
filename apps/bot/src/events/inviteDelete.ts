import type { Invite } from "discord.js"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

export async function onInviteDelete(_client: unknown, invite: Invite) {
  if (!invite.guild) return

  const db = getDb()

  await db.invite.deleteMany({
    where: { guildId: invite.guild.id, code: invite.code },
  })

  log("info", `Invite removed: ${invite.code}`)
}
