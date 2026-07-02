import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits } from "discord.js"
import { getDb } from "@feedy/database"
import { Command } from "./command.js"
import { xpForLevel } from "../services/leveling.js"
import { log } from "../utils/logger.js"

export class ManageLevelsCommand extends Command {
  builder = new SlashCommandBuilder()
    .setName("managelevels")
    .setDescription("Manage user XP and levels")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName("addxp")
        .setDescription("Add XP to a user")
        .addUserOption((opt) => opt.setName("user").setDescription("The user").setRequired(true))
        .addIntegerOption((opt) => opt.setName("amount").setDescription("XP to add").setRequired(true).setMinValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName("removexp")
        .setDescription("Remove XP from a user")
        .addUserOption((opt) => opt.setName("user").setDescription("The user").setRequired(true))
        .addIntegerOption((opt) => opt.setName("amount").setDescription("XP to remove").setRequired(true).setMinValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName("setxp")
        .setDescription("Set a user's total XP")
        .addUserOption((opt) => opt.setName("user").setDescription("The user").setRequired(true))
        .addIntegerOption((opt) => opt.setName("amount").setDescription("Total XP").setRequired(true).setMinValue(0))
    )
    .addSubcommand((sub) =>
      sub
        .setName("setlevel")
        .setDescription("Set a user's level (recalculates XP)")
        .addUserOption((opt) => opt.setName("user").setDescription("The user").setRequired(true))
        .addIntegerOption((opt) => opt.setName("level").setDescription("New level").setRequired(true).setMinValue(1))
    )

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand()
    const target = interaction.options.getUser("user", true)
    const guildId = interaction.guildId!
    const db = getDb()

    if (subcommand === "addxp") {
      const amount = interaction.options.getInteger("amount", true)

      const member = await db.guildMember.findUnique({
        where: { guildId_userId: { guildId, userId: target.id } },
      })

      const newXp = (member?.xp ?? 0) + amount
      const newLevel = Math.floor(Math.sqrt(newXp / 100))

      await db.guildMember.upsert({
        where: { guildId_userId: { guildId, userId: target.id } },
        create: { guildId, userId: target.id, xp: newXp, level: newLevel },
        update: { xp: newXp, level: newLevel },
      })

      log("info", `${interaction.user.tag} added ${amount} XP to ${target.tag} (now ${newXp} XP, level ${newLevel})`)
      await interaction.reply({
        content: `Added **${amount}** XP to ${target}. They now have **${newXp}** XP (level **${newLevel}**).`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "removexp") {
      const amount = interaction.options.getInteger("amount", true)

      const member = await db.guildMember.findUnique({
        where: { guildId_userId: { guildId, userId: target.id } },
      })

      const current = member?.xp ?? 0
      const newXp = Math.max(0, current - amount)
      const newLevel = Math.floor(Math.sqrt(newXp / 100))

      await db.guildMember.upsert({
        where: { guildId_userId: { guildId, userId: target.id } },
        create: { guildId, userId: target.id, xp: newXp, level: newLevel },
        update: { xp: newXp, level: newLevel },
      })

      log("info", `${interaction.user.tag} removed ${amount} XP from ${target.tag} (now ${newXp} XP, level ${newLevel})`)
      await interaction.reply({
        content: `Removed **${amount}** XP from ${target}. They now have **${newXp}** XP (level **${newLevel}**).`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "setxp") {
      const amount = interaction.options.getInteger("amount", true)
      const newLevel = Math.floor(Math.sqrt(amount / 100))

      await db.guildMember.upsert({
        where: { guildId_userId: { guildId, userId: target.id } },
        create: { guildId, userId: target.id, xp: amount, level: newLevel },
        update: { xp: amount, level: newLevel },
      })

      log("info", `${interaction.user.tag} set ${target.tag} XP to ${amount} (level ${newLevel})`)
      await interaction.reply({
        content: `Set ${target}'s XP to **${amount}** (level **${newLevel}**).`,
        flags: MessageFlags.Ephemeral,
      })
      return
    }

    if (subcommand === "setlevel") {
      const level = interaction.options.getInteger("level", true)
      const xp = xpForLevel(level)

      await db.guildMember.upsert({
        where: { guildId_userId: { guildId, userId: target.id } },
        create: { guildId, userId: target.id, xp, level },
        update: { xp, level },
      })

      log("info", `${interaction.user.tag} set ${target.tag} to level ${level} (${xp} XP)`)
      await interaction.reply({
        content: `Set ${target}'s level to **${level}** (**${xp.toLocaleString()}** total XP).`,
        flags: MessageFlags.Ephemeral,
      })
    }
  }
}
