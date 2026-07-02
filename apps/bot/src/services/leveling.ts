import { getDb } from "@feedy/database"

const XP_MIN = 15
const XP_MAX = 25
const XP_COOLDOWN_MS = 60

export function xpForLevel(level: number): number {
  return 100 * level * level
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100))
}

export function xpToNextLevel(currentLevel: number): number {
  return xpForLevel(currentLevel + 1) - xpForLevel(currentLevel)
}

export function xpProgress(xp: number, level: number): { current: number; needed: number } {
  const current = xp - xpForLevel(level)
  const needed = xpToNextLevel(level)
  return { current, needed }
}

export async function awardXp(guildId: string, userId: string): Promise<{ xp: number; level: number; leveledUp: boolean }> {
  const db = getDb()

  const member = await db.guildMember.findUnique({
    where: { guildId_userId: { guildId, userId } },
  })

  if (member && member.lastXpAt && Date.now() - member.lastXpAt.getTime() < XP_COOLDOWN_MS) {
    return { xp: member.xp, level: member.level, leveledUp: false }
  }

  const gained = Math.floor(Math.random() * (XP_MAX - XP_MIN + 1)) + XP_MIN
  const newXp = (member?.xp ?? 0) + gained
  const newLevel = levelFromXp(newXp)
  const leveledUp = newLevel > (member?.level ?? 1)

  await db.guildMember.upsert({
    where: { guildId_userId: { guildId, userId } },
    create: { guildId, userId, xp: newXp, level: newLevel, lastXpAt: new Date() },
    update: { xp: newXp, level: newLevel, lastXpAt: new Date() },
  })

  return { xp: newXp, level: newLevel, leveledUp }
}

export async function getRank(guildId: string, userId: string) {
  const db = getDb()

  const member = await db.guildMember.findUnique({
    where: { guildId_userId: { guildId, userId } },
  })

  if (!member) return null

  const rank = await db.guildMember.count({
    where: { guildId, xp: { gt: member.xp } },
  })

  return { ...member, rank: rank + 1 }
}

export async function getLeaderboard(guildId: string, limit = 10) {
  const db = getDb()

  return db.guildMember.findMany({
    where: { guildId },
    orderBy: { xp: "desc" },
    take: limit,
  })
}

export async function getLevelRewards(guildId: string) {
  const db = getDb()
  return db.levelReward.findMany({
    where: { guildId },
    orderBy: { level: "asc" },
  })
}

export async function setLevelReward(guildId: string, level: number, roleId: string) {
  const db = getDb()
  return db.levelReward.upsert({
    where: { guildId_level: { guildId, level } },
    create: { guildId, level, roleId },
    update: { roleId },
  })
}

export async function removeLevelReward(guildId: string, level: number) {
  const db = getDb()
  return db.levelReward.delete({
    where: { guildId_level: { guildId, level } },
  })
}

export async function checkAndApplyRewards(guildId: string, _userId: string, level: number) {
  const db = getDb()

  const rewards = await db.levelReward.findMany({
    where: { guildId, level: { lte: level } },
  })

  return rewards.map((r: { roleId: string }) => r.roleId)
}
