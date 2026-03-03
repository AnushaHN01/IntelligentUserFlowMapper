import type { CrawlResponse } from '../state/types';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export interface CrawlPayload {
  start_url: string;
  max_depth: number;
  max_pages: number;
  auth_headers: Record<string, string> | null;
}

export async function crawlSite(
  payload: CrawlPayload,
  signal: AbortSignal
): Promise<CrawlResponse> {
  const res = await fetch(`${API_BASE_URL}/crawl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(data?.detail || `Request failed with status ${res.status}`);
  }

  return res.json() as Promise<CrawlResponse>;
}