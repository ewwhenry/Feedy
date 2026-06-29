import { createMiddleware } from "hono/factory"
import { getRedis } from "../utils/redis.js"

export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401)
  }

  const token = authHeader.slice(7)
  const redis = getRedis()
  const userId = await redis.get(`session:${token}`)

  if (!userId) {
    return c.json({ error: "Session expired" }, 401)
  }

  c.set("userId", userId)
  await next()
})
