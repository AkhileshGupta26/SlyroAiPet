from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db.repository import SlyroRepository, create_repository
from app.routers import agent, companion, context, memories, world


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Initialize repository on startup and close cleanly on shutdown."""
    settings = get_settings()
    if not hasattr(application.state, "repo"):
        application.state.repo = await create_repository(settings)
    try:
        yield
    finally:
        repo: SlyroRepository | None = getattr(application.state, "repo", None)
        if repo is not None:
            await repo.close()


def create_app(repo_override: SlyroRepository | None = None) -> FastAPI:
    """Build and configure the FastAPI application instance."""
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        lifespan=lifespan,
    )

    if repo_override is not None:
        application.state.repo = repo_override

    raw_origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    allow_all = not raw_origins or raw_origins == ["*"]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"] if allow_all else raw_origins,
        allow_credentials=not allow_all,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/health", tags=["system"])
    async def health_check() -> dict[str, str]:
        """Return service health metadata."""
        return {
            "status": "ok",
            "service": settings.app_name,
            "env": settings.app_env,
        }

    application.include_router(companion.router)
    application.include_router(world.router)
    application.include_router(memories.router)
    application.include_router(context.router)
    application.include_router(agent.router)

    return application


app = create_app()
