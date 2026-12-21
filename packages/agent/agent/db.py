"""Database connection management."""

from typing import Any
import asyncpg
from agent.config import settings

pool: asyncpg.Pool | None = None


async def init_db() -> None:
    """Initialize the database connection pool."""
    global pool
    pool = await asyncpg.create_pool(
        settings.database_url,
        min_size=5,
        max_size=20,
    )


async def close_db() -> None:
    """Close the database connection pool."""
    global pool
    if pool:
        await pool.close()
        pool = None


async def query(sql: str, *args: Any) -> list[dict[str, Any]]:
    """Execute a query and return results as list of dicts."""
    if not pool:
        raise RuntimeError("Database pool not initialized")

    async with pool.acquire() as conn:
        rows = await conn.fetch(sql, *args)
        return [dict(row) for row in rows]


async def query_one(sql: str, *args: Any) -> dict[str, Any] | None:
    """Execute a query and return single result."""
    if not pool:
        raise RuntimeError("Database pool not initialized")

    async with pool.acquire() as conn:
        row = await conn.fetchrow(sql, *args)
        return dict(row) if row else None


async def execute(sql: str, *args: Any) -> str:
    """Execute a command (INSERT, UPDATE, DELETE)."""
    if not pool:
        raise RuntimeError("Database pool not initialized")

    async with pool.acquire() as conn:
        return await conn.execute(sql, *args)


async def set_tenant_context(conn: asyncpg.Connection, tenant_id: str, user_id: str) -> None:
    """Set tenant and user context for RLS policies."""
    await conn.execute(f"SET app.tenant_id = '{tenant_id}'")
    await conn.execute(f"SET app.user_id = '{user_id}'")
