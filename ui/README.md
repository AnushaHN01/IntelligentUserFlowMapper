# Intelligent User Flow Mapper – UI (React)

A React + TypeScript frontend that visualises the user flow structure of any website,
powered by the FastAPI crawler backend.

---

## What it does

- **Left panel — crawl configuration:**
  - Website URL with inline validation (must include `https://` or `http://`)
  - Authentication: None, Username & Password, or Bearer Token
  - Context-aware auth fields shown only when relevant
  - Start Crawl button disabled until all inputs are valid

- **Right panel — results:**
  - Crawl stats: pages visited, edges, max depth reached
  - Block-based linear flow diagram — one row per detected user flow
  - Global nav badges on steps classified as site-wide navigation
  - Inline error messages with specific failure reasons (timeout, unreachable, no pages found)
  - Loading state with time expectation hint for large sites

---

## Architecture decisions

**Context + reducer over component state**
All async lifecycle (loading, error, response) lives in a single reducer with four
actions. Impossible states (loading + error simultaneously) are structurally prevented.

**Split hooks: `useCrawlState` / `useCrawlDispatch`**
Components that only render don't re-subscribe to dispatch changes. Components that
only dispatch don't re-render on state updates.

**`useRef` for form values in `startCrawl`**
`startCrawl` is a stable `useCallback` reference that reads the latest form values
via a ref rather than closing over state — prevents stale form submissions and avoids
recreating the function on every keystroke.

**`AbortController` on fetch**
The crawl request can be cancelled on unmount. Abort errors are silently swallowed
and never shown as failures to the user.

**`React.lazy` + `Suspense` for flow visualization**
`FlowBlocks` only loads after a crawl succeeds — keeps the initial bundle lean.

**Frontend deduplication as safety net**
Flows are deduplicated by URL signature in `FlowBlocks` via `useMemo` — guards
against any duplicate paths the backend might return under edge cases.

---

## Prerequisites

Before running the frontend, ensure the following are installed:

| Tool | Minimum Version | Check | Download |
|---|---|---|---|
| Node.js | 18+ | `node --version` | [nodejs.org](https://nodejs.org) |
| npm | 9+ | `npm --version` | bundled with Node |

> **Note:** The backend must be running at `http://127.0.0.1:8000` before starting a crawl.
> See the backend README for setup instructions.

## Project structure
```
src/
├── api/crawl.ts          ← isolate fetch logic here
├── components/
│   ├── CrawlForm.tsx     ← input form, validation, submit
│   └── FlowBlocks.tsx    ← flow visualisation, deduplication
├── state/
│   ├── CrawlContext.tsx  ← reducer, context, hooks, fetch
│   └── types.ts          ← shared TypeScript types (mirrors API schema)
├── App.tsx               ← layout, conditional rendering, stats display
├── main.tsx              ← entry point, providers, StrictMode
└── styles.css            ← global styles, scoped flow container scroll
```
---

## Getting started
```bash
cd ui
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`) in your browser.
The backend must be running before starting a crawl.

---

## Known constraints

- **Auth is header-based.** Cookie sessions and OAuth flows are not supported.
- **Fixed crawl limits.** `max_depth: 3` and `max_pages: 50` are hardcoded in
  `CrawlContext.tsx`. Making these user-configurable is a straightforward extension. 
  NOTE: Can add a config layer for global confirguration.

