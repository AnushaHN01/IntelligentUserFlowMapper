from __future__ import annotations

from collections import deque
from typing import Deque, Dict, List, Set, Tuple
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from app.core.config import get_settings
from app.schemas.models import CrawlRequest, RawGraph, RawPage


def normalize_url(url: str) -> str:
    """Consistent URL normalization: strip fragment, query, and trailing slash."""
    parsed = urlparse(url)
    path = parsed.path.rstrip("/") or "/"
    return parsed._replace(path=path, fragment="", query="").geturl()


async def crawl_site(request: CrawlRequest) -> RawGraph:
    settings = get_settings()

    max_depth = min(request.max_depth, settings.max_allowed_depth)
    max_pages = min(request.max_pages, settings.max_allowed_pages)

    start = normalize_url(str(request.start_url))
    start_host = urlparse(start).netloc

    visited: Set[str] = set()
    queue: Deque[Tuple[str, int]] = deque([(start, 0)])
    pages: Dict[str, RawPage] = {}

    async with httpx.AsyncClient(
        timeout=settings.request_timeout_seconds,
        follow_redirects=True,
        headers={"User-Agent": settings.user_agent, **(request.auth_headers or {})},
    ) as client:
        while queue and len(visited) < max_pages:
            url, depth = queue.popleft()
            if url in visited or depth > max_depth:
                continue

            visited.add(url)

            try:
                response = await client.get(url)
            except httpx.HTTPError:
                if url == start:
                    raise
                continue

            final_url = normalize_url(str(response.url))
            if final_url != url:
                if final_url in visited:
                    continue
                visited.add(final_url)

            content_type = response.headers.get("Content-Type", "")
            if "text/html" not in content_type:
                continue

            soup = BeautifulSoup(response.text, "html.parser")

            title_tag = soup.find("title")
            title = title_tag.text.strip() if title_tag else None

            links: List[str] = []
            seen_links: Set[str] = set()

            for a_tag in soup.find_all("a", href=True):
                href = a_tag["href"].strip()
                if not href or href.startswith("#") or href.startswith("mailto:") or href.startswith("tel:"):
                    continue

                absolute = urljoin(final_url, href)
                parsed = urlparse(absolute)

                if parsed.netloc != start_host:
                    continue

                normalized = normalize_url(absolute)

                if normalized in seen_links:
                    continue
                seen_links.add(normalized)
                links.append(normalized)

                if normalized not in visited and depth + 1 <= max_depth:
                    queue.append((normalized, depth + 1))

            pages[final_url] = RawPage(url=final_url, title=title, links=links)

    return RawGraph(start_url=start, pages=pages)
