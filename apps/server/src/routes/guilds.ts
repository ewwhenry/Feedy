import { Hono } from "hono"
import { getDb } from "@feedy/database"
import { getRedis } from "../utils/redis.js"
import { env } from "@feedy/shared"

const discordApi = (path: string, init?: RequestInit) =>
  fetch(`https://discord.com/api${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${env.DISCORD_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  })

export const guildsRouter = new Hono()

// List user's Discord guilds (where bot is present)
guildsRouter.get("/", async (c) => {
  const authHeader = c.req.header("Authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json([], 401)
  }

  const sessionToken = authHeader.slice(7)
  const redis = getRedis()
  const userId = await redis.get(`session:${sessionToken}`)
  if (!userId) {
    return c.json([], 401)
  }

  const accessToken = await redis.get(`discord_token:${userId}`)
  if (!accessToken) {
    return c.json([], 401)
  }

  const res = await fetch("https://discord.com/api/users/@me/guilds", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  
  if (!res.ok) {
    return c.json([], 500)
  }

  const guilds: { id: string; name: string; icon: string | null; owner: boolean; permissions: string }[] = await res.json()

  const botGuilds = await getDb().guild.findMany({ select: { id: true } })
  const botGuildIds = new Set(botGuilds.map((g) => g.id))

  const filtered = guilds
    .filter((g) => botGuildIds.has(g.id))
    .map((g) => ({ id: g.id, name: g.name, icon: g.icon }))

  return c.json(filtered)
})

// Get guild config
guildsRouter.get("/:id/config", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")

  const config = await db.guildConfig.findUnique({
    where: { guildId },
  })

  return c.json(config ?? { guildId })
})

// Update guild config
guildsRouter.put("/:id/config", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")
  const body = await c.req.json()

  const config = await db.guildConfig.upsert({
    where: { guildId },
    create: { guildId, ...body },
    update: body,
  })

  return c.json(config)
})

// Get invite stats
guildsRouter.get("/:id/invites", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")

  const invites = await db.invite.findMany({
    where: { guildId },
    orderBy: { useCount: "desc" },
    include: { uses: true },
  })

  return c.json(invites)
})

// Get invite leaderboard
guildsRouter.get("/:id/invites/leaderboard", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")

  const invites = await db.invite.findMany({
    where: { guildId },
    orderBy: { useCount: "desc" },
  })

  const leaderboard = invites.reduce<
    Record<string, { inviterId: string; totalInvites: number; invites: typeof invites }>
  >((acc, inv) => {
    if (!acc[inv.inviterId]) {
      acc[inv.inviterId] = { inviterId: inv.inviterId, totalInvites: 0, invites: [] }
    }
    acc[inv.inviterId].totalInvites += inv.useCount
    acc[inv.inviterId].invites.push(inv)
    return acc
  }, {})

  return c.json(Object.values(leaderboard).sort((a, b) => b.totalInvites - a.totalInvites))
})

// List social feeds
guildsRouter.get("/:id/social-feeds", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")

  const feeds = await db.socialFeed.findMany({
    where: { guildId },
  })

  return c.json(feeds)
})

// Add social feed
guildsRouter.post("/:id/social-feeds", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")
  const body = await c.req.json()

  const feed = await db.socialFeed.create({
    data: {
      guildId,
      platform: body.platform,
      accountHandle: body.accountHandle,
      channelId: body.channelId,
    },
  })

  return c.json(feed, 201)
})

// Remove social feed
guildsRouter.delete("/:id/social-feeds/:feedId", async (c) => {
  const db = getDb()
  const { id: guildId, feedId } = c.req.param()

  await db.socialFeed.deleteMany({
    where: { id: feedId, guildId },
  })

  return c.json({ success: true })
})

// List Twitch streamers
guildsRouter.get("/:id/twitch", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")

  const streamers = await db.twitchStreamer.findMany({
    where: { guildId },
    orderBy: { createdAt: "desc" },
  })

  return c.json(streamers)
})

// Add Twitch streamer
guildsRouter.post("/:id/twitch", async (c) => {
  const db = getDb()
  const guildId = c.req.param("id")
  const body = await c.req.json()

  const config = await db.guildConfig.findUnique({ where: { guildId } })
  const limit = config?.twitchStreamerLimit ?? 5
  const count = await db.twitchStreamer.count({ where: { guildId } })

  if (count >= limit) {
    return c.json({ error: `Streamer limit of ${limit} reached` }, 400)
  }

  const existing = await db.twitchStreamer.findUnique({
    where: { guildId_streamerName: { guildId, streamerName: body.streamerName } },
  })

  if (existing) {
    return c.json({ error: "Streamer already tracked" }, 409)
  }

  const streamer = await db.twitchStreamer.create({
    data: {
      guildId,
      streamerName: body.streamerName,
      channelId: body.channelId,
      message: body.message ?? null,
    },
  })

  return c.json(streamer, 201)
})

// Remove Twitch streamer
guildsRouter.delete("/:id/twitch/:streamerId", async (c) => {
  const db = getDb()
  const { id: guildId, streamerId } = c.req.param()

  await db.twitchStreamer.deleteMany({
    where: { id: streamerId, guildId },
  })

  return c.json({ success: true })
})

// Get guild channels (text-based)
guildsRouter.get("/:id/channels", async (c) => {
  const guildId = c.req.param("id")

  const res = await discordApi(`/guilds/${guildId}/channels`)
  if (!res.ok) return c.json([], 500)

  const channels: { id: string; name: string; type: number }[] = await res.json()

  const filtered = channels
    .filter((ch) => [0, 5, 15].includes(ch.type))
    .map((ch) => ({ id: ch.id, name: ch.name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return c.json(filtered)
})

// Get guild roles
guildsRouter.get("/:id/roles", async (c) => {
  const guildId = c.req.param("id")

  const res = await discordApi(`/guilds/${guildId}/roles`)
  if (!res.ok) return c.json([], 500)

  const roles: { id: string; name: string; color: number }[] = await res.json()

  const filtered = roles
    .filter((r) => r.id !== guildId)
    .map((r) => ({ id: r.id, name: r.name, color: r.color }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return c.json(filtered)
})
