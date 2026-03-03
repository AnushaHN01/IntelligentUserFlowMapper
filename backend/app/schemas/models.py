from __future__ import annotations

from typing import Any, Dict, List, Literal, Set

from pydantic import BaseModel, Field, HttpUrl, validator


class HealthResponse(BaseModel):
    status: Literal["ok"]


class CrawlRequest(BaseModel):
    start_url: HttpUrl = Field(..., description="Starting URL for the crawl")
    max_depth: int = Field(3, ge=0, le=10, description="Maximum crawl depth")
    max_pages: int = Field(50, ge=1, le=500, description="Maximum number of pages to visit")
    auth_headers: Dict[str, str] | None = Field(
        default=None, description="Optional HTTP headers to send with each request"
    )


class FlowNode(BaseModel):
    id: str
    url: HttpUrl
    title: str | None = None
    is_global_nav: bool = False


class FlowEdge(BaseModel):
    id: str | None = None
    source: str
    target: str
    label: str | None = None
    type: Literal["normal", "global_nav"] = "normal"


class CrawlStats(BaseModel):
    pages_visited: int
    edges: int
    max_depth_reached: int


class FlowStep(BaseModel):
    """
    One step in a linear user flow, ready for direct frontend rendering.
    """

    node_id: str
    url: HttpUrl
    title: str | None = None
    depth: int
    is_global_nav: bool = False


class LinearFlow(BaseModel):
    """
    An ordered path of steps, e.g.:
    Home -> Login -> Product Listing -> Product Details -> Checkout
    """

    id: str
    steps: List[FlowStep]


class CrawlResponse(BaseModel):
    nodes: List[FlowNode]
    edges: List[FlowEdge]
    stats: CrawlStats
    # Directly consumable, low-noise flows for the UI.
    flows: List[LinearFlow] = Field(default_factory=list)


class RawPage(BaseModel):
    url: HttpUrl
    title: str | None = None
    links: Set[HttpUrl] = Field(default_factory=set)


class RawGraph(BaseModel):
    # Remember the start URL so flow extraction can use it as the root.
    start_url: HttpUrl
    pages: Dict[str, RawPage] = Field(default_factory=dict)

    @validator("pages", pre=True)
    def _ensure_dict(cls, value: Any) -> Dict[str, Any]:
        return dict(value)

