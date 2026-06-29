import { Hono } from "hono"
import { getDb } from "@feedy/database"

export const guildsRouter = new Hono()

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
