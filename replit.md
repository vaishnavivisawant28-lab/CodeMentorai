# CodeMentor AI

## Overview

AI-powered code analysis platform where developers paste or edit code and receive deep AI analysis: root cause identification, error detection, specific fixes, optimizations, creative suggestions, and security audits. Includes a full code repository (public/private projects), in-browser code execution, Monaco IDE editor, and Replit Auth for user accounts.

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
- **Auth**: Replit Auth (OpenID Connect / PKCE)
- **Code Editor**: Monaco Editor (`@monaco-editor/react`)
- **Security**: Helmet, express-rate-limit (200 req/15min), trust proxy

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
  replit-auth-web/ # useAuth() hook for frontend auth state
```

## Key Commands

- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client hooks and Zod schemas from OpenAPI spec
- `pnpm run typecheck` — full TypeScript check (libs + apps)
- `pnpm --filter @workspace/db run push` — push schema changes to database
- `pnpm --filter @workspace/db run db:seed` — seed the database with example analyses

## Key Files

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for API)
- `lib/db/src/schema/analyses.ts` — analyses table (explanation, issues, rootCause, fixes, optimizations, suggestions)
- `lib/db/src/schema/projects.ts` — projects table (userId FK, isPublic, title, description, code, language)
- `lib/db/src/schema/auth.ts` — users and sessions tables for Replit Auth
- `artifacts/api-server/src/routes/auth.ts` — OIDC login/callback/logout routes
- `artifacts/api-server/src/routes/analyses.ts` — CRUD + PATCH (update code) routes
- `artifacts/api-server/src/routes/projects.ts` — repository CRUD with owner-only protection
- `artifacts/api-server/src/routes/execute.ts` — sandboxed code execution (JS, Python, Ruby, PHP, Go)
- `artifacts/api-server/src/routes/openai/analyses.ts` — SSE streaming with enhanced prompts
- `artifacts/codementor-ai/src/pages/workspace.tsx` — main code submission page with Monaco
- `artifacts/codementor-ai/src/pages/history.tsx` — analysis history page
- `artifacts/codementor-ai/src/pages/analysis.tsx` — split-view analysis with 7 AI tabs + run code
- `artifacts/codementor-ai/src/pages/projects.tsx` — repository listing page
- `artifacts/codementor-ai/src/pages/project-detail.tsx` — project detail with edit + run
- `artifacts/codementor-ai/src/hooks/use-stream-analysis.ts` — SSE streaming hook
- `artifacts/codementor-ai/src/components/code-editor.tsx` — Monaco editor wrapper
- `artifacts/codementor-ai/src/components/output-panel.tsx` — execution output display

## AI Analysis Sections (7 tabs on analysis page)

1. **Explanation** — what the code does, architecture, patterns
2. **Issues** — bugs with severity ratings (🔴🟠🟡🟢)
3. **Root Cause** — WHY issues exist, not just what they are
4. **Fixes** — exact corrected code with before/after
5. **Optimizations** — performance + readability improvements
6. **Ideas/Suggestions** — creative extensions and new feature ideas
7. **Security** — vulnerabilities, injection risks, remediation

## SSE Streaming Endpoint

`POST /api/openai/analyses/:id/analyze`
- Body: `{ focusArea: "all" | "explanation" | "issues" | "fixes" | "optimizations" | "rootcause" | "suggestions" }`
- Events: `data: { content }`, `data: { done: true }`, `data: { error }`
- Use `fetch` + `ReadableStream` (NOT `EventSource`) — requires POST with body

## Code Execution Endpoint

`POST /api/execute`
- Body: `{ code: string, language: string }`
- Supported: JavaScript, TypeScript (tsx), Python, Ruby, PHP, Go
- Timeout: 10 seconds, output cap: 50KB

## Security Measures

- Replit Auth (OIDC/PKCE) for user accounts
- Helmet.js for HTTP security headers
- Rate limiting: 200 req per 15 min per IP
- Private projects only accessible to owner
- JSON body size limit: 1MB
- Sandboxed code execution with timeout + output cap

## Theme

Dark navy/indigo IDE theme:
- Background: `hsl(224 71% 4%)` — deep dark navy
- Primary: `hsl(245 85% 65%)` — violet
- Font: Inter (UI), JetBrains Mono (code)
- All CSS vars defined in `artifacts/codementor-ai/src/index.css`

## DB Schema

**analyses**: id, title, code, language, explanation, issues, optimizations, rootCause, fixes, suggestions, status, created_at, updated_at

**projects**: id, userId (FK → users), title, description, code, language, isPublic, created_at, updated_at

**users**: id, email, firstName, lastName, profileImageUrl, created_at, updated_at (managed by Replit Auth)

**sessions**: sid, sess (JSON), expire (managed by Replit Auth)
