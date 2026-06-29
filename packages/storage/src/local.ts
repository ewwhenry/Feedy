import { mkdir, writeFile, readFile, unlink } from "node:fs/promises"
import { join, dirname } from "node:path"
import type { StorageProvider, LocalStorageProviderOptions } from "./interface.js"

export class LocalStorageProvider implements StorageProvider {
  private config: LocalStorageProviderOptions

  constructor(config: LocalStorageProviderOptions) {
    this.config = config
  }

  async putObject(key: string, body: Buffer, _contentType: string): Promise<string> {
    const filePath = join(this.config.basePath, key)
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, body)
    return this.getPublicUrl(key)
  }

  async getObject(key: string): Promise<Buffer> {
    const filePath = join(this.config.basePath, key)
    return readFile(filePath)
  }

  async deleteObject(key: string): Promise<void> {
    const filePath = join(this.config.basePath, key)
    await unlink(filePath)
  }

  async getPublicUrl(key: string): Promise<string> {
    return `${this.config.baseUrl}/api/storage/${key}`
  }
}
