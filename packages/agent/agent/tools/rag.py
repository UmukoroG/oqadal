"""RAG tool for document search."""

from typing import Any
import structlog
from openai import AsyncOpenAI

from agent.config import settings
from agent.tools.registry import ToolResult
from agent.db import pool

logger = structlog.get_logger()


class RAGTool:
    """Tool for searching documents using RAG."""

    def __init__(self, tenant_id: str):
        self.tenant_id = tenant_id
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def _get_embedding(self, text: str) -> list[float]:
        """Get embedding for a text query."""
        response = await self.client.embeddings.create(
            model=settings.openai_embedding_model,
            input=text,
        )
        return response.data[0].embedding

    async def search(self, query: str, limit: int = 5) -> ToolResult:
        """Search documents for relevant passages."""
        if not pool:
            # Return fallback for demo
            return self._fallback_search(query)

        try:
            # Get query embedding
            embedding = await self._get_embedding(query)

            # Search using pgvector
            async with pool.acquire() as conn:
                rows = await conn.fetch(
                    """
                    SELECT
                        dc.content,
                        d.title,
                        d.source_url,
                        dc.metadata,
                        1 - (dc.embedding <=> $1::vector) as similarity
                    FROM document_chunks dc
                    JOIN documents d ON dc.document_id = d.id
                    WHERE dc.tenant_id = $2
                    ORDER BY dc.embedding <=> $1::vector
                    LIMIT $3
                    """,
                    embedding,
                    self.tenant_id,
                    limit,
                )

            if not rows:
                return self._fallback_search(query)

            passages = [
                {
                    "content": row["content"],
                    "title": row["title"],
                    "source": row["source_url"],
                    "similarity": float(row["similarity"]),
                }
                for row in rows
            ]

            return ToolResult(
                success=True,
                data={"passages": passages, "count": len(passages)},
                citations=[
                    {
                        "source": p["title"] or p["source"] or "Help Documentation",
                        "content": p["content"][:200] + "..." if len(p["content"]) > 200 else p["content"],
                        "metadata": {"similarity": p["similarity"]},
                    }
                    for p in passages
                ],
            )

        except Exception as e:
            logger.error("RAG search failed", error=str(e))
            return self._fallback_search(query)

    def _fallback_search(self, query: str) -> ToolResult:
        """Fallback search with static demo content."""
        # Demo help content
        help_docs = [
            {
                "title": "Refund Policy",
                "content": "Refunds are processed within 5-7 business days after we receive your return. The refund will be credited to your original payment method. For orders paid by credit card, it may take an additional 3-5 business days for the refund to appear on your statement.",
            },
            {
                "title": "Shipping Information",
                "content": "Standard shipping takes 3-5 business days. Express shipping takes 1-2 business days. All orders are processed within 24 hours. You will receive a tracking number via email once your order ships.",
            },
            {
                "title": "Subscription Management",
                "content": "You can manage your subscription from your account dashboard. Changes to your subscription will take effect at the start of your next billing cycle. To cancel, go to Settings > Subscription > Cancel.",
            },
            {
                "title": "Payment Methods",
                "content": "We accept Visa, Mastercard, American Express, and PayPal. All payments are processed securely. You can update your payment method in your account settings.",
            },
            {
                "title": "Order Changes",
                "content": "Orders can be modified within 1 hour of placement. After that, the order enters processing and cannot be changed. Contact support if you need to make changes to a processing order.",
            },
        ]

        query_lower = query.lower()
        relevant = []

        for doc in help_docs:
            # Simple keyword matching for demo
            title_lower = doc["title"].lower()
            content_lower = doc["content"].lower()

            score = 0
            for word in query_lower.split():
                if len(word) > 3:
                    if word in title_lower:
                        score += 2
                    if word in content_lower:
                        score += 1

            if score > 0:
                relevant.append({**doc, "score": score})

        relevant.sort(key=lambda x: x["score"], reverse=True)
        passages = relevant[:3] if relevant else help_docs[:2]

        return ToolResult(
            success=True,
            data={
                "passages": passages,
                "count": len(passages),
                "note": "Demo help documentation",
            },
            citations=[
                {
                    "source": p["title"],
                    "content": p["content"],
                    "metadata": {"type": "help_doc"},
                }
                for p in passages
            ],
        )
