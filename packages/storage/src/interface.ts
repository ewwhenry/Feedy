export interface StorageProvider {
  putObject(key: string, body: Buffer, contentType: string): Promise<string>
  getObject(key: string): Promise<Buffer>
  deleteObject(key: string): Promise<void>
  getPublicUrl(key: string): Promise<string>
}

export interface LocalStorageProviderOptions {
  basePath: string
  baseUrl: string
}
