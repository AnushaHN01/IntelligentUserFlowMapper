# Intelligent User Flow Mapper – Backend

A FastAPI service that crawls a target web application and produces a **simplified user flow representation** — not a raw link graph, but a set of meaningful navigation paths a user would actually take.

---

## Architecture

The system has two cleanly separated layers at backend, each with a single responsibility:

```
CrawlRequest
     │
     ▼
┌─────────────┐
│  crawler.py │  Fetches raw HTML, extracts internal links, respects depth/page limits
└──────┬──────┘
       │ RawGraph (pages + links, no interpretation)
       ▼
┌──────────────────┐
│ flow_extractor.py│  Detects global nav, assigns depths, extracts linear flows
└──────┬───────────┘
       │ CrawlResponse (nodes, edges, flows, stats)
       ▼
  Frontend / API consumer
```

---

## Features

- Accepts a **start URL**, crawl depth/page limits, and optional HTTP headers for auth.
- BFS-based crawl of **internal links only**, with:
  - Visited-set tracking to prevent revisits and infinite loops.
  - HTML-only parsing — skips CSS, JS, images, PDFs.
  - URL normalization (trailing slash, fragment, query stripping) for consistent deduplication.
  - Redirect-aware page storage — final destination URL is used as the canonical key.
- Produces a **clean user flow graph** with global nav detection and linear path extraction.

---

## Smart Flow Extraction — How It Works

This is the core of the system. Five steps transform a raw link graph into readable user flows:

### Step 1 — Global Navigation Detection

Count how many distinct pages link to each target URL. If that ratio meets or exceeds the threshold (default `0.6`), the target is classified as **global navigation**.

```python
GLOBAL_NAV_THRESHOLD_RATIO = 0.6

link_counter[target_url] / total_pages >= threshold  →  global_nav = True
```

These are navbar links, footers, login buttons — present everywhere, not meaningful as flow edges.

### Step 2 — Forward-Only Graph Construction

Rather than using the full link graph (which has cycles, back-links, and cross-links), we assign a **BFS depth** to every page from the start URL, then only keep edges where `depth[target] == depth[source] + 1`.

This eliminates:
- Cycles (page A → page B → page A)
- Back-edges (deeper page linking back to root)
- Cross-edges (two pages at the same depth linking to each other)

The result is a clean DAG (directed acyclic graph) representing forward user progression.

**Key design decision:** The start URL seeds depth-1 discovery using *all* its outbound edges (including global nav), because global nav pages *are* the top-level sections of most sites. From depth-1 onward, only normal edges are followed. This prevents the BFS from starving on sites where the homepage only links to navbar destinations.

### Step 3 — Linear Flow Extraction

DFS on the forward graph produces root-to-leaf paths. Each path is a `LinearFlow` — an ordered sequence of steps a user would take. These map directly to how a designer or PM reads a flow diagram.

Safety caps prevent explosion on dense graphs:
```python
MAX_FLOW_LENGTH = 15   # max steps in a single flow
MAX_FLOWS = 30         # max flows returned
```

### Why This Approach

| Naive approach | This approach |
|---|---|
| 341 edges for a 24-page site | ~10 meaningful flows |
| Every page connects to every page | Only forward, purposeful navigation |
| Unreadable force-directed graph | Scannable linear step sequences |

---

## API Reference

### `GET /api/health`
Simple liveness check.

### `POST /api/crawl`

**Request body:**
```json
{
  "start_url": "https://example.com",
  "max_depth": 3,
  "max_pages": 50,
  "auth_headers": {
    "Authorization": "Bearer <token>"
  }
}
```

**Response body:**
```json
{
  "nodes": [
    {
      "id": "https://example.com/",
      "url": "https://example.com/",
      "title": "Home",
      "is_global_nav": true
    }
  ],
  "edges": [
    {
      "id": "e_0_1",
      "source": "https://example.com/",
      "target": "https://example.com/pricing",
      "label": null,
      "type": "normal"
    }
  ],
  "flows": [
    {
      "id": "flow_1",
      "steps": [
        { "node_id": "https://example.com/", "url": "https://example.com/", "title": "Home", "depth": 0, "is_global_nav": false },
        { "node_id": "https://example.com/pricing", "url": "https://example.com/pricing", "title": "Pricing", "depth": 1, "is_global_nav": false }
      ]
    }
  ],
  "stats": {
    "pages_visited": 24,
    "edges": 341,
    "max_depth_reached": 2
  }
}
```

**Error responses:**
| Status | Meaning |
|---|---|
| `400` | Invalid request (bad URL, constraint violation) |
| `422` | Crawl succeeded but no pages were reachable (bot-blocked, auth required) |
| `502` | Start URL could not be reached |
| `504` | Start URL timed out |

---

## Known Constraints & Trade-offs

- **Static HTML only.** JavaScript-rendered SPAs (React, Vue, Angular) won't have their client-side routes discovered. This is a deliberate scope decision — the crawler uses `httpx` + `BeautifulSoup`, not a headless browser. Playwright integration would be additive via a `RawGraph`-compatible crawler.

- **The 0.6 threshold is a heuristic.** It works well for sites with consistent navbars. Sites with highly dynamic navigation or per-section menus may need tuning. The constant is isolated in `flow_extractor.py` for easy adjustment.

- **Query parameters are stripped during normalization.** This deduplicates paginated or tracked URLs (e.g. `?page=2`, `?ref=nav`) but means faceted search pages won't be individually crawled. Correct trade-off for flow mapping; wrong for SEO auditing.

- **Auth support is header-based.** Cookie-based auth and OAuth flows are not supported. The `auth_headers` architecture makes adding them additive, not a rewrite.

---

## Prerequisites

| Tool | Minimum Version | Check | Download |
|---|---|---|---|
| Python | 3.9+ | `python --version` | [python.org](https://python.org) |
| pip | bundled with Python | `pip --version` | — |
| Node.js | 18+ | `node --version` | [nodejs.org](https://nodejs.org) |
| npm | 9+ | `npm --version` | bundled with Node |


**Note:** Both services must be running simultaneously for the app to work:
- Backend on `http://127.0.0.1:8000`
- Frontend on `http://localhost:5173`

## Running the Service

```bash
# 1. Create and activate a virtual environment
python -m venv venv
.\venv\Scripts\activate        # Windows
source venv/bin/activate       # macOS/Linux

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the API
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API available at `http://localhost:8000`
Interactive docs at `http://localhost:8000/docs`