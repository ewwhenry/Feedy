import { config } from "dotenv"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

config({ path: resolve(__dirname, "../../../.env") })

export const env = {
  DISCORD_TOKEN: process.env.DISCORD_TOKEN ?? "",
  DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID ?? "",
  DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET ?? "",
  DISCORD_REDIRECT_URI: process.env.DISCORD_REDIRECT_URI ?? "http://localhost:3000/api/auth/callback",

  DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://feedy:feedy@localhost:5432/feedy",
  REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",

  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER ?? "local",
  STORAGE_LOCAL_PATH: process.env.STORAGE_LOCAL_PATH ?? "./data/storage",
  STORAGE_BASE_URL: process.env.STORAGE_BASE_URL ?? "http://localhost:3001",

  PORT: parseInt(process.env.PORT ?? "3001", 10),
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:3000",

  TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID ?? "",
  TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET ?? "",

  GITHUB_TOKEN: process.env.GITHUB_TOKEN ?? "",
}
