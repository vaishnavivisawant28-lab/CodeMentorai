# CodeMentor AI

## Overview

AI-powered code analysis app where developers paste code and receive multi-step AI analysis: explanation, issue detection, and optimization suggestions. Built as a pnpm monorepo with a React/Vite frontend, Express API backend, PostgreSQL DB, and OpenAI streaming via Replit AI Integrations.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Wouter routing + TanStack Query + shadcn/ui + Tailwind
- **AI**: OpenAI `gpt-5.4` via Replit AI Integrations (SSE streaming)

## Architecture

```
artifacts/
  codementor-ai/   # React/Vite frontend (path: /)
  api-server/      # Express 5 API (path: /api)
lib/
  db/              # Drizzle ORM schema + migrations
  api-spec/        # OpenAPI spec (openapi.yaml) + Orval codegen config
  api-zod/         # Generated Zod schemas from OpenAPI
  api-client-react/# Generated TanStack Query hooks from OpenAPI
```

## Key Commands

- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client hooks and Zod schemas from OpenAPI spec
- `pnpm run typecheck` — full TypeScript check (libs + apps)
- `pnpm --filter @workspace/db run db:push` — push schema changes to database
- `pnpm --filter @workspace/db run db:seed` — seed the database with example analyses

## Key Files

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for API)
- `lib/db/src/schema/analyses.ts` — DB table definition
- `artifacts/api-server/src/routes/analyses.ts` — CRUD routes
- `artifacts/api-server/src/routes/openai/analyses.ts` — SSE streaming analysis route
- `artifacts/codementor-ai/src/pages/workspace.tsx` — main code submission page
- `artifacts/codementor-ai/src/pages/history.tsx` — analysis history
- `artifacts/codementor-ai/src/pages/analysis.tsx` — split-view analysis detail page
- `artifacts/codementor-ai/src/hooks/use-stream-analysis.ts` — SSE streaming hook

## SSE Streaming Endpoint

`POST /api/openai/analyses/:id/analyze`
- Body: `{ focusArea: "all" }`
- Events: `data: { content }`, `data: { done: true }`, `data: { error }`
- Use `fetch` + `ReadableStream` (NOT `EventSource`) — requires POST with body

## Theme

Dark navy/indigo IDE theme:
- Background: `hsl(224 71% 4%)` — deep dark navy
- Primary: `hsl(245 85% 65%)` — violet
- Font: Inter (UI), JetBrains Mono (code)
- All CSS vars defined in `artifacts/codementor-ai/src/index.css`

## Analyses DB Schema

Table `analyses`: id, title, code, language, explanation, issues, optimizations, status (pending/analyzing/completed/failed), created_at, updated_at.
