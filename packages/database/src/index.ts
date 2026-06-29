import { PrismaClient } from "@prisma/client"

export * from "@prisma/client"

let prisma: PrismaClient | null = null

export function getDb(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient()
  }
  return prisma
}
