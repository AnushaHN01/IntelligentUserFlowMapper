from __future__ import annotations

from collections import Counter, deque
from typing import Deque, Dict, List

from app.schemas.models import (
    CrawlResponse,
    CrawlStats,
    FlowEdge,
    FlowNode,
    FlowStep,
    LinearFlow,
    RawGraph,
)

GLOBAL_NAV_THRESHOLD_RATIO = 0.6
MAX_FLOW_LENGTH = 15
MAX_FLOWS = 30

def build_flow_representation(raw_graph: RawGraph) -> CrawlResponse:
    pages = raw_graph.pages
    total_pages = max(len(pages), 1)
    start = str(raw_graph.start_url)

    link_counter: Counter[str] = Counter()
    for page in pages.values():
        unique_targets = {str(link) for link in page.links}
        link_counter.update(unique_targets)

    global_nav_urls = {
        url for url, count in link_counter.items()
        if count / total_pages >= GLOBAL_NAV_THRESHOLD_RATIO
    }

    nodes: Dict[str, FlowNode] = {}
    for url, page in pages.items():
        is_global_nav = url in global_nav_urls
        nodes[url] = FlowNode(
            id=url, url=url, title=page.title, is_global_nav=is_global_nav,
        )
    for url in global_nav_urls:
        if url not in nodes:
            nodes[url] = FlowNode(id=url, url=url, title=None, is_global_nav=True)

    edges: List[FlowEdge] = []
    for i, (source_url, page) in enumerate(pages.items()):
        for j, target_url in enumerate(page.links):
            target_str = str(target_url)
            edge_type = "global_nav" if target_str in global_nav_urls else "normal"
            edges.append(FlowEdge(
                id=f"e_{i}_{j}", source=source_url, target=target_str,
                label=None, type=edge_type,
            ))

    forward_adj: Dict[str, List[str]] = {url: [] for url in nodes.keys()}
    for edge in edges:
        src, tgt = edge.source, edge.target
        if src == start:
            forward_adj.setdefault(src, []).append(tgt)
        elif edge.type != "global_nav":
            forward_adj.setdefault(src, []).append(tgt)

    depths: Dict[str, int] = {}
    if start in nodes:
        queue: Deque[str] = deque([start])
        depths[start] = 0
        while queue:
            current = queue.popleft()
            current_depth = depths[current]
            for neighbor in forward_adj.get(current, []):
                if neighbor in depths:
                    continue
                depths[neighbor] = current_depth + 1
                if depths[neighbor] < MAX_FLOW_LENGTH:
                    queue.append(neighbor)

    max_depth_reached = max(depths.values()) if depths else 0

    flow_adj: Dict[str, List[str]] = {}
    for src, targets in forward_adj.items():
        if src not in depths:
            continue
        for tgt in targets:
            if tgt in depths and depths[tgt] == depths[src] + 1:
                flow_adj.setdefault(src, []).append(tgt)

    flows: List[LinearFlow] = []

    def build_flow(path_urls: List[str]) -> LinearFlow:
        steps = [
            FlowStep(
                node_id=nodes[url].id, url=nodes[url].url,
                title=nodes[url].title, depth=depths.get(url, 0),
                is_global_nav=nodes[url].is_global_nav,
            )
            for url in path_urls
        ]
        return LinearFlow(id=f"flow_{len(flows) + 1}", steps=steps)

    def dfs(node: str, path: List[str]) -> None:
        if len(flows) >= MAX_FLOWS:
            return
        if len(path) > MAX_FLOW_LENGTH:
            flows.append(build_flow(path))
            return
        children = flow_adj.get(node, [])
        if not children:
            flows.append(build_flow(path))
            return
        for child in children:
            if child in path:
                continue
            dfs(child, path + [child])

    if start in depths:
        dfs(start, [start])

    stats = CrawlStats(
        pages_visited=len(pages),
        edges=len(edges),
        max_depth_reached=max_depth_reached,
    )
    return CrawlResponse(nodes=list(nodes.values()), edges=edges, stats=stats, flows=flows)
