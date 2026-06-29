import { Hono } from "hono"
import { env } from "@feedy/shared"
import { createStorageProvider } from "@feedy/storage"

export const storageRouter = new Hono()

const storage = createStorageProvider({
  local: {
    basePath: env.STORAGE_LOCAL_PATH,
    baseUrl: env.STORAGE_BASE_URL,
  },
})

// Upload a file
storageRouter.post("/upload", async (c) => {
  const body = await c.req.parseBody()
  const file = body["file"] as File | undefined

  if (!file) {
    return c.json({ error: "No file provided" }, 400)
  }

  const key = body["key"] as string | undefined
  if (!key) {
    return c.json({ error: "No key provided" }, 400)
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const url = await storage.putObject(key, buffer, file.type)

  return c.json({ url, key })
})

// Get a file
storageRouter.get("/*", async (c) => {
  const key = c.req.path.replace("/api/storage/", "")
  if (!key) {
    return c.json({ error: "No key provided" }, 400)
  }

  try {
    const buffer = await storage.getObject(key)
    return c.newResponse(new Uint8Array(buffer), 200, {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "public, max-age=31536000",
    })
  } catch {
    return c.json({ error: "Not found" }, 404)
  }
})

// Delete a file
storageRouter.delete("/*", async (c) => {
  const key = c.req.path.replace("/api/storage/", "")
  if (!key) {
    return c.json({ error: "No key provided" }, 400)
  }

  try {
    await storage.deleteObject(key)
    return c.json({ success: true })
  } catch {
    return c.json({ error: "Not found" }, 404)
  }
})
