# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Sales Video App — a video calling application for sales representatives to conduct live video sessions with customers, featuring real-time image sharing. Built with Azure Communication Services. UI text and comments are in Japanese.

## Tech Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Frontend:** React 18, Vite, TypeScript
- **Backend:** Express.js, TypeScript (tsx)
- **Real-time:** Azure Communication Services (Calling SDK + Data Channels)
- **Shared types:** Internal `@sales-video/shared-types` package
- **Requirements:** Node.js >= 20, pnpm >= 9.15.0

## Commands

All commands run from `sales-video-app/` root:

```bash
pnpm install                # Install dependencies
pnpm dev                    # Start all dev servers (API :3001, Sales Portal :5173, Customer App :5174)
pnpm build                  # Build all packages (Turbo handles dependency order)
pnpm typecheck              # Type check all packages
pnpm lint                   # Lint all packages
pnpm clean                  # Remove dist/ and node_modules/
```

Run commands for a single package:

```bash
pnpm --filter @sales-video/api-server dev
pnpm --filter @sales-video/customer-app dev
pnpm --filter @sales-video/sales-portal dev
pnpm --filter @sales-video/shared-types build
```

**Important:** After modifying `shared-types`, rebuild it before the consuming apps can see changes:
```bash
pnpm --filter @sales-video/shared-types build
```

## Architecture

### Workspace Structure

```
sales-video-app/
├── apps/
│   ├── api-server/        # Express backend (port 3001)
│   ├── customer-app/      # Customer-facing React app (port 5174)
│   └── sales-portal/      # Sales rep React app (port 5173)
└── packages/
    └── shared-types/      # Shared TypeScript types & helpers
```

### Session Flow

1. Sales rep creates a session via Sales Portal → API generates a 6-digit invite code
2. Customer enters invite code in Customer App → joins the session
3. Both users connect to the same Azure Communication Services room
4. Sales rep can share images with customer via ACS Data Channels
5. Either party can end the session

### API Server (`apps/api-server/`)

Express server with two route groups:
- **`/api/session`** — CRUD for sessions (create, join, get by ID/code/user, end, delete)
- **`/api/token`** — ACS token create/refresh

Session storage is in-memory (Map-based stub in `services/redis.ts`, not actual Redis). Configuration loads from root `.env` file via `config.ts`.

Error handling uses a custom `AppError` class with `asyncHandler` wrapper for async routes.

### Frontend Apps

Both React apps follow the same pattern:
- **Context** (`CallContext.tsx` / `SessionContext.tsx`) — global state for session and ACS credentials
- **Hooks** (`useAcs.ts`, `useDataChannel.ts`) — ACS call management and data channel messaging
- **API client** (`api/client.ts`) — typed fetch wrapper targeting `/api/*`
- **Vite proxy** — dev server proxies `/api` requests to `localhost:3001`

Key difference: Sales Portal initiates sessions and sends images; Customer App joins sessions and receives images.

### Shared Types (`packages/shared-types/`)

Exports from two modules:
- **`session.ts`** — `Session`, `SessionParticipant`, `SessionStatus`, request/response types, `generateInviteCode()`, `generateSessionId()`
- **`dataChannel.ts`** — Data channel message types (`ImageChangeMessage`, `HeartbeatMessage`, etc.), serialization helpers, `DATA_CHANNEL_IDS`

## Environment Configuration

Copy `.env.example` to `.env` at the monorepo root. Required:
- `ACS_CONNECTION_STRING` — Azure Communication Services connection string
- `PORT` — API server port (default 3001)
- `SALES_PORTAL_URL` / `CUSTOMER_APP_URL` — CORS origins for the frontend apps

## Notes

- No test framework is configured
- No ESLint/Prettier configuration exists
- Authentication is stubbed — sales user ID is hardcoded as `sales_user_001` in `SessionContext.tsx`
- TypeScript strict mode is enabled globally
