"""Tool registry for managing available tools."""

from dataclasses import dataclass, field
from typing import Any, Callable, Awaitable
import structlog

from agent.tools.sql import SQLTool
from agent.tools.rag import RAGTool

logger = structlog.get_logger()


@dataclass
class ToolResult:
    """Result from a tool execution."""

    success: bool
    data: dict[str, Any] | None = None
    error: str | None = None
    citations: list[dict[str, Any]] = field(default_factory=list)


@dataclass
class Tool:
    """A tool that the agent can use."""

    name: str
    description: str
    parameters: dict[str, Any]
    handler: Callable[..., Awaitable[ToolResult]]


class ToolRegistry:
    """Registry of tools available to the agent."""

    def __init__(self, tenant_id: str, user_id: str):
        self.tenant_id = tenant_id
        self.user_id = user_id
        self._tools: dict[str, Tool] = {}
        self._register_default_tools()

    def _register_default_tools(self) -> None:
        """Register the default set of tools."""
        # SQL tool for structured queries
        sql_tool = SQLTool(self.tenant_id, self.user_id)
        self._tools["query_transactions"] = Tool(
            name="query_transactions",
            description="Query the customer's transaction history. Returns payment records including amount, merchant, date, and status. Use this for questions about spending, payments, or charges.",
            parameters={
                "type": "object",
                "properties": {
                    "merchant_name": {
                        "type": "string",
                        "description": "Filter by merchant name (optional, partial match)",
                    },
                    "start_date": {
                        "type": "string",
                        "description": "Start date in YYYY-MM-DD format (optional)",
                    },
                    "end_date": {
                        "type": "string",
                        "description": "End date in YYYY-MM-DD format (optional)",
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of results (default 10, max 50)",
                    },
                },
                "required": [],
            },
            handler=sql_tool.query_transactions,
        )

        self._tools["calculate_spending"] = Tool(
            name="calculate_spending",
            description="Calculate total spending for the customer. Use this for questions like 'how much did I spend' on something. Always use this tool for arithmetic - never calculate yourself.",
            parameters={
                "type": "object",
                "properties": {
                    "merchant_name": {
                        "type": "string",
                        "description": "Filter by merchant name (optional)",
                    },
                    "start_date": {
                        "type": "string",
                        "description": "Start date in YYYY-MM-DD format (optional)",
                    },
                    "end_date": {
                        "type": "string",
                        "description": "End date in YYYY-MM-DD format (optional)",
                    },
                    "category": {
                        "type": "string",
                        "description": "Filter by category (optional)",
                    },
                },
                "required": [],
            },
            handler=sql_tool.calculate_spending,
        )

        self._tools["get_subscriptions"] = Tool(
            name="get_subscriptions",
            description="Get the customer's active subscriptions and their next payment dates.",
            parameters={
                "type": "object",
                "properties": {},
                "required": [],
            },
            handler=sql_tool.get_subscriptions,
        )

        self._tools["get_account_balance"] = Tool(
            name="get_account_balance",
            description="Get the customer's current account balance including any credits or outstanding charges.",
            parameters={
                "type": "object",
                "properties": {},
                "required": [],
            },
            handler=sql_tool.get_account_balance,
        )

        self._tools["query_orders"] = Tool(
            name="query_orders",
            description="Query the customer's order history. Returns order details including items, status, and shipping information.",
            parameters={
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "string",
                        "description": "Specific order ID to look up",
                    },
                    "status": {
                        "type": "string",
                        "description": "Filter by order status (pending, shipped, delivered, returned)",
                    },
                    "start_date": {
                        "type": "string",
                        "description": "Start date in YYYY-MM-DD format",
                    },
                    "end_date": {
                        "type": "string",
                        "description": "End date in YYYY-MM-DD format",
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum results (default 10)",
                    },
                },
                "required": [],
            },
            handler=sql_tool.query_orders,
        )

        self._tools["get_order_tracking"] = Tool(
            name="get_order_tracking",
            description="Get shipping and tracking information for a specific order.",
            parameters={
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "string",
                        "description": "The order ID to track",
                    },
                },
                "required": ["order_id"],
            },
            handler=sql_tool.get_order_tracking,
        )

        # RAG tool for document search
        rag_tool = RAGTool(self.tenant_id)
        self._tools["search_help_docs"] = Tool(
            name="search_help_docs",
            description="Search help documentation and FAQs for answers to general questions about policies, procedures, or how things work.",
            parameters={
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The question or topic to search for",
                    },
                },
                "required": ["query"],
            },
            handler=rag_tool.search,
        )

    def register(self, tool: Tool) -> None:
        """Register a custom tool."""
        self._tools[tool.name] = tool

    def get_schemas(self) -> list[dict[str, Any]]:
        """Get OpenAI-compatible tool schemas."""
        return [
            {
                "type": "function",
                "function": {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.parameters,
                },
            }
            for tool in self._tools.values()
        ]

    async def execute(self, name: str, args: dict[str, Any]) -> ToolResult:
        """Execute a tool by name."""
        tool = self._tools.get(name)
        if not tool:
            return ToolResult(
                success=False,
                error=f"Unknown tool: {name}",
            )

        try:
            return await tool.handler(**args)
        except Exception as e:
            logger.error("Tool execution failed", tool=name, error=str(e))
            return ToolResult(
                success=False,
                error=f"Tool execution failed: {str(e)}",
            )
