export function log(level: "info" | "warn" | "error", message: string, meta?: Record<string, unknown>) {
  const timestamp = new Date().toISOString()
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : ""
  console[level](`[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`)
}
