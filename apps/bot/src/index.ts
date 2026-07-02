import { env } from "@feedy/shared"
import { createClient } from "./client.js"
import { registerCommands } from "./commands/index.js"
import { registerEvents } from "./events/index.js"
import { SocialFeedService } from "./services/socialFeed.js"
import { TwitchService } from "./services/twitch.js"
import { GitHubService } from "./services/github.js"
import { cacheGuildInvites } from "./services/inviteTracker.js"

async function main() {
  const client = await createClient()

  registerCommands(client)
  registerEvents(client)

  client.once("ready", () => {
    console.log(`[BOOT] Discord token: ${env.DISCORD_TOKEN ? "set" : "MISSING"}`)
    console.log(`[BOOT] Twitch client ID: ${env.TWITCH_CLIENT_ID ? "set" : "MISSING"}`)
    console.log(`[BOOT] Twitch client secret: ${env.TWITCH_CLIENT_SECRET ? "set" : "MISSING"}`)

    const feeds = new SocialFeedService(client)
    feeds.start()

    const twitch = new TwitchService(client)
    twitch.start()

    const github = new GitHubService(client)
    github.start()

    for (const guild of client.guilds.cache.values()) {
      cacheGuildInvites(client, guild.id)
    }
  })

  await client.login(env.DISCORD_TOKEN)
}

main().catch((err) => {
  console.error("Failed to start bot:", err)
  process.exit(1)
})
