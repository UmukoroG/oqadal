"""FastAPI application entry point."""

import structlog
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agent.config import settings
from agent.orchestrator.core import Orchestrator
from agent.db import init_db, close_db

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer(),
    ],
    wrapper_class=structlog.stdlib.BoundLogger,
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
)

logger = structlog.get_logger()

app = FastAPI(
    title="Oqadal",
    description="AI agent for customer account questions",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    """Request model for chat endpoint."""

    tenant_id: str
    user_id: str
    conversation_id: str
    message: str
    history: list[dict[str, str]] = []


class Citation(BaseModel):
    """Citation in a response."""

    source: str
    content: str
    metadata: dict | None = None


class ToolCallInfo(BaseModel):
    """Information about a tool call."""

    name: str
    input: dict
    output: dict | None


class ChatResponse(BaseModel):
    """Response model for chat endpoint."""

    content: str
    citations: list[Citation] = []
    toolCalls: list[ToolCallInfo] = []


@app.on_event("startup")
async def startup():
    """Initialize database connection pool on startup."""
    await init_db()
    logger.info("Agent started", host=settings.host, port=settings.port)


@app.on_event("shutdown")
async def shutdown():
    """Close database connections on shutdown."""
    await close_db()
    logger.info("Agent shutdown")


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy", "version": "0.1.0"}


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Process a chat message and return agent response."""
    logger.info(
        "Chat request received",
        tenant_id=request.tenant_id,
        user_id=request.user_id,
        conversation_id=request.conversation_id,
    )

    try:
        orchestrator = Orchestrator(
            tenant_id=request.tenant_id,
            user_id=request.user_id,
        )

        result = await orchestrator.process(
            message=request.message,
            history=request.history,
        )

        return ChatResponse(
            content=result.content,
            citations=[
                Citation(source=c.source, content=c.content, metadata=c.metadata)
                for c in result.citations
            ],
            toolCalls=[
                ToolCallInfo(name=t.name, input=t.input, output=t.output)
                for t in result.tool_calls
            ],
        )

    except Exception as e:
        logger.error("Chat processing failed", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to process request")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "agent.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )
