import type { StorageProvider } from "./interface.js"

interface S3Config {
  endpoint: string
  accessKey: string
  secretKey: string
  bucket: string
  region: string
  publicUrlBase: string
}

export class S3StorageProvider implements StorageProvider {
  private config: S3Config

  constructor(config: S3Config) {
    this.config = config
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<string> {
    const url = new URL(`${this.config.endpoint}/${this.config.bucket}/${key}`)
    const response = await fetch(url.toString(), {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        Authorization: this.buildAuthHeader("PUT", key),
      },
      body: new Uint8Array(body),
    })
    if (!response.ok) {
      throw new Error(`S3 put failed: ${response.statusText}`)
    }
    return this.getPublicUrl(key)
  }

  async getObject(key: string): Promise<Buffer> {
    const url = new URL(`${this.config.endpoint}/${this.config.bucket}/${key}`)
    const response = await fetch(url.toString(), {
      headers: { Authorization: this.buildAuthHeader("GET", key) },
    })
    if (!response.ok) {
      throw new Error(`S3 get failed: ${response.statusText}`)
    }
    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }

  async deleteObject(key: string): Promise<void> {
    const url = new URL(`${this.config.endpoint}/${this.config.bucket}/${key}`)
    const response = await fetch(url.toString(), {
      method: "DELETE",
      headers: { Authorization: this.buildAuthHeader("DELETE", key) },
    })
    if (!response.ok) {
      throw new Error(`S3 delete failed: ${response.statusText}`)
    }
  }

  async getPublicUrl(key: string): Promise<string> {
    return `${this.config.publicUrlBase}/${this.config.bucket}/${key}`
  }

  private buildAuthHeader(_method: string, _key: string): string {
    return ""
  }
}
