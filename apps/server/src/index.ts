import { serve } from "@hono/node-server"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { env } from "@feedy/shared"
import { guildsRouter } from "./routes/guilds.js"
import { authRouter } from "./routes/auth.js"
import { storageRouter } from "./routes/storage.js"

const app = new Hono()

app.use("*", logger())
app.use("*", cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
}))

app.route("/api/guilds", guildsRouter)
app.route("/api/auth", authRouter)
app.route("/api/storage", storageRouter)

app.get("/api/health", (c) => c.json({ status: "ok" }))

serve({ fetch: app.fetch, port: env.PORT }, () => {
  console.log(`Server running on http://localhost:${env.PORT}`)
})

export default app
