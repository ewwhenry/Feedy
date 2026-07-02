import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits, EmbedBuilder } from "discord.js"
import { Command } from "./command.js"
import { getLevelRewards, setLevelReward, removeLevelReward } from "../services/leveling.js"
import { log } from "../utils/logger.js"

export class LevelRewardCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("levelreward")
    .setDescription("Configure rewards for reaching levels")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a role reward for a level")
        .addIntegerOption((opt) =>
          opt.setName("level").setDescription("The level to reward").setRequired(true).setMinValue(1)
        )
        .addRoleOption((opt) =>
          opt.setName("role").setDescription("The role to assign").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a level reward")
        .addIntegerOption((opt) =>
          opt.setName("level").setDescription("The level to remove the reward from").setRequired(true).setMinValue(1)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List all level rewards")
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const guildId = interaction.guildId!

    if (subcommand === "add") {
      const level = interaction.options.getInteger("level", true)
      const role = interaction.options.getRole("role", true)

      if (!interaction.guild!.members.me!.permissions.has(PermissionFlagsBits.ManageRoles)) {
        await interaction.reply({
          content: "I need the Manage Roles permission to assign rewards.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      if (role.managed || role.id === guildId) {
        await interaction.reply({
          content: "Cannot assign bot-managed or @everyone roles.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      if (role.position >= interaction.guild!.members.me!.roles.highest.position) {
        await interaction.reply({
          content: "That role is higher than my highest role. Move my role above it.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      await setLevelReward(guildId, level, role.id)
      log("info", `Level reward set in ${interaction.guild!.name}: level ${level} -> ${role.name}`)

      await interaction.reply({
        content: `Reward set: reaching level **${level}** will give ${role}.`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "remove") {
      const level = interaction.options.getInteger("level", true)

      try {
        await removeLevelReward(guildId, level)
        await interaction.reply({
          content: `Removed reward for level **${level}**.`,
          flags: MessageFlags.Ephemeral,
        })
      } catch {
        await interaction.reply({
          content: `No reward found for level **${level}**.`,
          flags: MessageFlags.Ephemeral,
        })
      }
      return
    }

    if (subcommand === "list") {
      const rewards = await getLevelRewards(guildId)

      if (rewards.length === 0) {
        await interaction.reply({
          content: "No level rewards configured for this server.",
          flags: MessageFlags.Ephemeral,
        })
        return
      }

      const lines = rewards.map((r: { roleId: string; level: number }) => {
        const role = interaction.guild!.roles.cache.get(r.roleId)
        return `**Level ${r.level}** → ${role ?? `<@&${r.roleId}>`}`
      })

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle("Level Rewards")
        .setDescription(lines.join("\n"))
        .setTimestamp()

      await interaction.reply({ embeds: [embed] })
    }
  }
}
