import type { Invite } from "discord.js"
import { getDb } from "@feedy/database"
import { log } from "../utils/logger.js"

export async function onInviteCreate(_client: unknown, invite: Invite) {
  if (!invite.guild || !invite.inviter) return

  const db = getDb()

  await db.invite.upsert({
    where: {
      guildId_code: { guildId: invite.guild.id, code: invite.code },
    },
    create: {
      guildId: invite.guild.id,
      code: invite.code,
      inviterId: invite.inviter.id,
      isTemporary: invite.temporary ?? false,
      maxAge: invite.maxAge ?? null,
    },
    update: {},
  })

  log("info", `Invite tracked: ${invite.code} created by ${invite.inviter.tag}`)
}
