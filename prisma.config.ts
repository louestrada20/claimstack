import { config } from 'dotenv'
import { existsSync } from 'fs'
import { defineConfig } from 'prisma/config'

// Load .env.local first if it exists (local dev), otherwise fall back to .env
if (existsSync('.env.local')) {
  config({ path: '.env.local' })
} else {
  config() // loads .env by default
}

// Get DATABASE_URL from environment, with fallback for prisma generate
// During Vercel's postinstall, env vars may not be available yet
// The dummy URL allows generate to complete; runtime uses real URL from Vercel env
const databaseUrl = process.env.DATABASE_URL || 'postgresql://placeholder:placeholder@localhost:5432/placeholder'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: databaseUrl,
    ...(process.env.DIRECT_URL ? { directUrl: process.env.DIRECT_URL } as Record<string, string> : {}),
  },
})
