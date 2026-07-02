# Feedy

Discord bot with social media feed pulling, invite tracking, and custom welcome/leave images. Monorepo with Hono API server + Next.js dashboard.

## Stack
- **Runtime**: Bun (preferred), Node via tsx for dev scripts
- **Package manager**: pnpm
- **Monorepo**: Turborepo 2.x + pnpm workspaces
- **Database**: PostgreSQL + Redis (Docker Compose)
- **ORM**: Prisma (shared package)
- **API**: Hono (apps/server)
- **Website**: Next.js 15 App Router (apps/website)
- **Image generation**: @napi-rs/canvas
- **Auth**: Discord OAuth2 sessions in Redis

## Structure
```
apps/
  bot/       — Discord.js client, slash commands, event handlers, services
  server/    — Hono API (guilds, auth, storage routes)
  website/   — Next.js dashboard (landing, dashboard, guild config)
packages/
  config/     — tsconfig presets only
  database/   — Prisma schema + shared client (6 models)
  shared/     — Types, constants, env config (dotenv)
  storage/    — S3-compatible abstraction (local filesystem impl)
```

## Key decisions
- Bot reads DB directly via `@feedy/database` (not through API) for latency
- Instagram polling every 5min using Puppeteer web scraper
- Invite cache in memory on bot start, updated on inviteCreate/Delete
- Storage is S3-abstracted; local filesystem now, swap via env
- Auth token in localStorage; OAuth callback passes token via redirect query param
- All `process.env` reads centralized in `packages/shared/src/config.ts`, imported as `env.*`

## Env vars (load from root .env via dotenv in config.ts)
- `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`
- (no Twitter — removed; Instagram is the only social platform)
- `DATABASE_URL`, `REDIS_URL`
- `STORAGE_PROVIDER`, `STORAGE_LOCAL_PATH`, `STORAGE_BASE_URL`
- `PORT`, `CORS_ORIGIN`
- `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_DISCORD_CLIENT_ID` (website .env.local)

## Common commands
```bash
pnpm build             — Turbo build all packages
pnpm dev               — Turbo parallel dev (all apps)
pnpm --filter <pkg> dev — Single package dev
pnpm typecheck          — TypeScript check all packages
```

## Prisma
- Schema: `packages/database/prisma/schema.prisma`
- After schema changes: `prisma migrate dev --schema packages/database/prisma/schema.prisma`
- Shared client: `import { getDb } from "@feedy/database"`

## Notable patterns
- `Suspense` wrapper required for `useSearchParams()` in Next.js 15
- Canvas welcome image: `@napi-rs/canvas` (gradient bg, avatar crop, text)
- REST commands: `REST().setToken(env.DISCORD_TOKEN)` in registerCommands
- Storage provider created via `createStorageProvider({ local: {...} })` accepting options
- Turbo 2.x uses `tasks` key (not `pipeline`)
