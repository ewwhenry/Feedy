import { Hono } from "hono"
import { env } from "@feedy/shared"
import { getDb } from "@feedy/database"
import { getRedis } from "../utils/redis.js"
import { randomUUID } from "node:crypto"

export const authRouter = new Hono()

// Discord OAuth2 callback
authRouter.post("/discord", async (c) => {
  const { code } = await c.req.json()
  if (!code) {
    return c.json({ error: "Missing code" }, 400)
  }

  const clientId = env.DISCORD_CLIENT_ID
  const clientSecret = env.DISCORD_CLIENT_SECRET
  const redirectUri = env.DISCORD_REDIRECT_URI

  if (!clientId || !clientSecret || !redirectUri) {
    return c.json({ error: "Discord OAuth not configured" }, 500)
  }

  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  })

  if (!tokenResponse.ok) {
    return c.json({ error: "Failed to exchange code" }, 400)
  }

  const tokenData = await tokenResponse.json()
  const accessToken = tokenData.access_token

  const userResponse = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!userResponse.ok) {
    return c.json({ error: "Failed to fetch user" }, 500)
  }

  const discordUser = await userResponse.json()
  const db = getDb()

  await db.user.upsert({
    where: { id: discordUser.id },
    create: {
      id: discordUser.id,
      username: discordUser.username,
      avatar: discordUser.avatar,
      lastLogin: new Date(),
    },
    update: {
      username: discordUser.username,
      avatar: discordUser.avatar,
      lastLogin: new Date(),
    },
  })

  const sessionToken = randomUUID()
  const redis = getRedis()
  await redis.set(`session:${sessionToken}`, discordUser.id, "EX", 86400 * 7)
  await redis.set(`discord_token:${discordUser.id}`, accessToken, "EX", 86400 * 7)

  return c.json({ token: sessionToken, user: discordUser })
})

// Get current user
authRouter.get("/me", async (c) => {
  const authHeader = c.req.header("Authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json(null)
  }

  const token = authHeader.slice(7)
  const redis = getRedis()
  const userId = await redis.get(`session:${token}`)

  if (!userId) {
    return c.json(null)
  }

  const db = getDb()
  const user = await db.user.findUnique({ where: { id: userId } })

  return c.json(user)
})

// Logout
authRouter.post("/logout", async (c) => {
  const authHeader = c.req.header("Authorization")
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7)
    const redis = getRedis()
    await redis.del(`session:${token}`)
  }

  return c.json({ success: true })
})
