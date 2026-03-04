import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { PrismaClient } from "@/generated/prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  pool: Pool | undefined
}

// Create connection pool (reuse in dev to prevent multiple pools)
if (!globalForPrisma.pool) {
  globalForPrisma.pool = new Pool({ connectionString: process.env.DATABASE_URL })
}

// Create adapter from pool
const adapter = new PrismaPg(globalForPrisma.pool)

// Create Prisma client with adapter
if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma

// Only for dev environment we set a global for the prisma instance and pool.
// If there is no global set, then we initialize a new PrismaClient with adapter.
// If there is already one assigned/initialized, then we just take that one instead of init'ing a new one.
// We can only have ONE prisma instance and ONE pool in our dev environment.
// HOT RELOADING can cause issues with this, so this is a safeguard/prevents issues.
