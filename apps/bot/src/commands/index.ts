import { Client, REST, Routes, MessageFlags } from "discord.js"
import { env } from "@feedy/shared"
import { log } from "../utils/logger.js"
import { WelcomeCommand } from "./welcome.js"
import { LeaveCommand } from "./leave.js"
import { InvitesCommand } from "./invites.js"
import { SocialCommand } from "./social.js"
import { RecentPostsCommand } from "./recentposts.js"
import { DebugCommand } from "./debug.js"
import { TwitchCommand } from "./twitch.js"
import { GitHubCommand } from "./github.js"
import { RankCommand } from "./rank.js"
import { LeaderboardCommand } from "./leaderboard.js"
import { LevelRewardCommand } from "./levelreward.js"
import { LevelSettingsCommand } from "./levelsettings.js"
import { ManageLevelsCommand } from "./managelevels.js"
import type { Command } from "./command.js"

const commands: Command[] = [
  new WelcomeCommand(),
  new LeaveCommand(),
  new InvitesCommand(),
  new SocialCommand(),
  new RecentPostsCommand(),
  new DebugCommand(),
  new TwitchCommand(),
  new GitHubCommand(),
  new RankCommand(),
  new LeaderboardCommand(),
  new LevelRewardCommand(),
  new LevelSettingsCommand(),
  new ManageLevelsCommand(),
]

const commandMap = new Map<string, Command>()
for (const cmd of commands) {
  commandMap.set(cmd.name, cmd)
}

export async function registerCommands(client: Client) {
  const rest = new REST({ version: "10" }).setToken(env.DISCORD_TOKEN)

  client.once("ready", async () => {
    try {
      const data = await rest.put(
        Routes.applicationCommands(client.user!.id),
        { body: commands.map((c) => c.builder.toJSON()) },
      )
      log("info", `Registered ${(data as unknown[]).length} slash commands`)
    } catch (err) {
      log("error", "Failed to register commands", { error: String(err) })
    }
  })

  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return

    const cmd = commandMap.get(interaction.commandName)
    if (!cmd) return

    try {
      await cmd.execute(interaction)
    } catch (err) {
      log("error", `Command /${interaction.commandName} failed`, { error: String(err) })
      await interaction.reply({
        content: "An error occurred while executing that command.",
        flags: MessageFlags.Ephemeral,
      }).catch(() => {})
    }
  })
}
