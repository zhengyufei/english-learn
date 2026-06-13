# Next.js Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Express/static JavaScript app with a typed Next.js App Router React application while preserving the existing SQLite data and audio cache.

**Architecture:** Server-only SQLite and audio modules live under `src/server`, Next route handlers expose `/api/*`, and React client components consume typed API functions with TanStack Query and Zustand. UI primitives follow shadcn/Radix/Tailwind conventions but remain local and editable.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, Radix UI, lucide-react, TanStack Query, Zustand, MSW, Vitest, React Testing Library, better-sqlite3.

---

### Task 1: Lock Behavior With Tests

**Files:**
- Create: `src/lib/__tests__/segments.test.ts`
- Create: `src/components/__tests__/word-detail.test.tsx`
- Create: `src/lib/__tests__/api-client.test.ts`
- Create: `src/test/setup.ts`

- [ ] Write tests for segment joining, root color indexing, and type labels.
- [ ] Write a component test for word detail rendering with a decomposed word.
- [ ] Write API-client tests using MSW for query string construction and HTTP errors.
- [ ] Run `npm test` and verify the suite fails because the new modules do not exist yet.

### Task 2: Build Server Modules and API Routes

**Files:**
- Create: `src/server/db.ts`
- Create: `src/server/audio.ts`
- Create: `src/app/api/**/route.ts`
- Create: `src/lib/types.ts`

- [ ] Port `db.js` to typed `src/server/db.ts`.
- [ ] Keep the root `words.db` path and WAL behavior.
- [ ] Port audio cache behavior to `src/server/audio.ts`.
- [ ] Add Next route handlers for words, counts, segments, roots, and audio.
- [ ] Verify API behavior with tests and manual curl-style checks.

### Task 3: Build React UI

**Files:**
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`
- Create: `src/components/**/*.tsx`
- Create: `src/store/use-word-filters.ts`
- Create: `src/lib/api-client.ts`
- Create: `src/lib/segments.ts`

- [ ] Add provider setup for TanStack Query.
- [ ] Build shadcn-style UI primitives.
- [ ] Build filter toolbar, stats strip, root rail, word list, detail panel, and segment display components.
- [ ] Use lucide icons for search, reset, and audio controls.
- [ ] Keep text compact and responsive across desktop and mobile.

### Task 4: Convert Scripts and Remove JavaScript Sources

**Files:**
- Create/modify: `tools/*.ts`
- Delete: `server.js`, `db.js`, `import.js`, `seed.js`, `public/app.js`, `public/index.html`, `public/style.css`, `tools/*.mjs`
- Modify: `package.json`

- [ ] Convert import/seed/auto helper scripts to TypeScript run through `tsx`.
- [ ] Remove old Express and static frontend files.
- [ ] Ensure `git ls-files '*.js' '*.mjs' '*.cjs'` returns no source files.

### Task 5: Verify and Document

**Files:**
- Create: `docs/NEXTJS_MIGRATION_REVIEW.md`

- [ ] Run `npm test`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run build`.
- [ ] Start the Next dev server and verify the UI in a browser.
- [ ] Review the diff for data safety and architecture consistency.
- [ ] Write the final migration document explaining choices, component approach, UI approach, and resulting architecture.
