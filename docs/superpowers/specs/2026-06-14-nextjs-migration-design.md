# Next.js Migration Design

## Context

The current app is Express serving static HTML/CSS/JavaScript. It works for the small local tool, but all UI behavior lives in one imperative DOM file and the backend API is separate from the frontend runtime. The migration should demonstrate a modern AI-friendly React style: small typed modules, component boundaries, tests, and explicit data flow.

## Chosen Stack

- Next.js App Router with TypeScript for routing, server code, API route handlers, and React UI.
- Tailwind CSS with local shadcn-style components for fast, inspectable UI work.
- Radix UI primitives for accessible Select, Tabs, and ScrollArea behavior.
- lucide-react for icons.
- TanStack Query for server state: words, counts, segments, selected word details.
- Zustand for client UI state: filters and selected word.
- MSW plus Vitest and React Testing Library for API-client and component tests.

## Architecture

`src/server` owns SQLite, audio caching, and import-safe query functions. Next API route handlers in `src/app/api` call those server modules and preserve the previous `/api/*` contract where practical. `src/lib` owns shared types, API client functions, and pure segment helpers. `src/store` owns filter and selection UI state. `src/components` is split into UI primitives and feature components.

The page itself is a thin server component that renders providers and the `WordExplorer` client component. The client component uses TanStack Query for server data and Zustand for local filters. This keeps React components declarative while leaving SQLite access on the server side only.

## UI Direction

The interface should feel like a compact learning workstation, not a marketing page. It uses dense but calm panels, a left root rail, a center searchable word list, and a right detail surface. Segment colors remain the core visual language: prefix, root, suffix, and connector are distinct, with root colors cycling for multi-root words. Buttons use icons where the action is obvious, with accessible labels.

## Data Safety

The migration must not recreate `words.db`, delete rows, or clear `audio/`. The database path remains the project root `words.db`. SQLite WAL side files stay ignored. Audio caching remains under project root `audio/` and remains ignored by Git.

## Verification

The work is accepted only when:

- `npm test` passes.
- `npm run typecheck` passes.
- `npm run build` passes.
- Browser verification confirms the app renders, searches, selects a word, shows segmentation, and exposes audio controls.
- A database count check confirms the database still has rows and no accidental pending spike caused by migration.
