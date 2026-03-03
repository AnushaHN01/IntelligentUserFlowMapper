import httpx
from fastapi import APIRouter, HTTPException

from app.core.crawler import crawl_site
from app.core.flow_extractor import build_flow_representation
from app.schemas.models import CrawlRequest, CrawlResponse, HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(status="ok")


@router.post("/crawl", response_model=CrawlResponse)
async def crawl(request: CrawlRequest) -> CrawlResponse:
    try:
        raw_graph = await crawl_site(request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Start URL timed out") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Could not reach start URL: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unexpected error during crawl") from exc

    if not raw_graph.pages:
        raise HTTPException(
            status_code=422,
            detail="No pages could be crawled. The site may be blocking crawlers or require authentication.",
        )

    return build_flow_representation(raw_graph)