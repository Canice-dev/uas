import 'dotenv/config'

import { defineConfig } from 'drizzle-kit'

const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'Set DATABASE_URL_UNPOOLED (recommended) or DATABASE_URL to run Drizzle Kit.',
  )
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: connectionString },
})
