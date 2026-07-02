import { LocalStorageProvider } from "./local.js"
// S3 import will be added when MinIO support is needed
import type { StorageProvider, LocalStorageProviderOptions } from "./interface.js"

export type { StorageProvider, LocalStorageProviderOptions }
export { LocalStorageProvider }

export function createStorageProvider(options?: {
  type?: "local" | "s3"
  local?: LocalStorageProviderOptions
}): StorageProvider {
  const provider = options?.type ?? "local"

  if (provider === "s3") {
    throw new Error("S3 provider not yet configured — use local for now")
  }

  return new LocalStorageProvider(
    options?.local ?? {
      basePath: "./data/storage",
      baseUrl: "http://localhost:3001",
    },
  )
}
