import { Client, Events } from "discord.js"
import { onGuildMemberAdd } from "./guildMemberAdd.js"
import { onGuildMemberRemove } from "./guildMemberRemove.js"
import { onInviteCreate } from "./inviteCreate.js"
import { onInviteDelete } from "./inviteDelete.js"
import { onGuildCreate } from "./guildCreate.js"
import { registerMessageXp } from "./messageCreate.js"
import { log } from "../utils/logger.js"

export function registerEvents(client: Client) {
  registerMessageXp(client)
  client.on(Events.ClientReady, () => {
    log("info", `Logged in as ${client.user!.tag}`)
  })

  client.on(Events.GuildCreate, (guild) => {
    onGuildCreate(guild)
  })

  client.on(Events.GuildMemberAdd, (member) => {
    onGuildMemberAdd(client, member).catch((err) =>
      log("error", "guildMemberAdd handler failed", { error: String(err) })
    )
  })

  client.on(Events.GuildMemberRemove, (member) => {
    onGuildMemberRemove(client, member).catch((err) =>
      log("error", "guildMemberRemove handler failed", { error: String(err) })
    )
  })

  client.on(Events.InviteCreate, (invite) => {
    onInviteCreate(client, invite)
  })

  client.on(Events.InviteDelete, (invite) => {
    onInviteDelete(client, invite)
  })
}
