"""Core orchestrator for the AI agent."""

from dataclasses import dataclass, field
from typing import Any
import json
import structlog
from openai import AsyncOpenAI

from agent.config import settings
from agent.tools import ToolRegistry, ToolResult
from agent.guardrails import GuardrailsEngine

logger = structlog.get_logger()


@dataclass
class Citation:
    """A citation from a tool result."""

    source: str
    content: str
    metadata: dict | None = None


@dataclass
class ToolCallRecord:
    """Record of a tool call for audit."""

    name: str
    input: dict
    output: dict | None = None


@dataclass
class OrchestratorResult:
    """Result from the orchestrator."""

    content: str
    citations: list[Citation] = field(default_factory=list)
    tool_calls: list[ToolCallRecord] = field(default_factory=list)


SYSTEM_PROMPT = """You are a helpful customer support assistant for {tenant_name}. You help customers with questions about their account, orders, payments, and subscriptions.

IMPORTANT RULES:
1. NEVER perform arithmetic yourself. Always use tools to calculate sums, averages, or any math.
2. ALWAYS cite the source of information you provide. Use data from tools, not assumptions.
3. Only answer questions about the customer's own account data. Do not speculate about other customers.
4. If you cannot find information or are unsure, say so clearly.
5. For sensitive actions (refunds, cancellations), explain what the customer needs to do rather than taking action.

You have access to tools to query the customer's data. Use them to answer questions accurately.

Current context:
- Customer ID: {user_id}
- Tenant: {tenant_id}
"""


class Orchestrator:
    """Orchestrates the AI agent with tool calling."""

    def __init__(self, tenant_id: str, user_id: str):
        self.tenant_id = tenant_id
        self.user_id = user_id
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
        self.tools = ToolRegistry(tenant_id=tenant_id, user_id=user_id)
        self.guardrails = GuardrailsEngine(tenant_id=tenant_id)

    async def process(
        self, message: str, history: list[dict[str, str]]
    ) -> OrchestratorResult:
        """Process a message and return a response."""

        # Check guardrails before processing
        guard_result = await self.guardrails.check_input(message)
        if not guard_result.allowed:
            return OrchestratorResult(
                content=guard_result.message or "I cannot help with that request.",
                citations=[],
                tool_calls=[],
            )

        # Build messages
        messages = self._build_messages(message, history)

        # Get tool schemas
        tool_schemas = self.tools.get_schemas()

        # Track tool calls for audit
        tool_call_records: list[ToolCallRecord] = []
        citations: list[Citation] = []

        # Agent loop
        for _ in range(settings.max_tool_calls):
            response = await self.client.chat.completions.create(
                model=settings.openai_model,
                messages=messages,
                tools=tool_schemas if tool_schemas else None,
                tool_choice="auto" if tool_schemas else None,
                temperature=0.3,
            )

            assistant_message = response.choices[0].message

            # If no tool calls, we have the final response
            if not assistant_message.tool_calls:
                content = assistant_message.content or ""

                # Check output guardrails
                guard_result = await self.guardrails.check_output(
                    content, [t.output for t in tool_call_records if t.output]
                )
                if not guard_result.allowed:
                    content = guard_result.message or content

                # Add disclaimer if needed
                if guard_result.disclaimer:
                    content += f"\n\n_{guard_result.disclaimer}_"

                return OrchestratorResult(
                    content=content,
                    citations=citations,
                    tool_calls=tool_call_records,
                )

            # Add assistant message with tool calls
            messages.append(assistant_message)

            # Execute tool calls
            for tool_call in assistant_message.tool_calls:
                tool_name = tool_call.function.name
                try:
                    tool_args = json.loads(tool_call.function.arguments)
                except json.JSONDecodeError:
                    tool_args = {}

                logger.info(
                    "Executing tool",
                    tool=tool_name,
                    args=tool_args,
                    tenant_id=self.tenant_id,
                    user_id=self.user_id,
                )

                # Execute tool
                result = await self.tools.execute(tool_name, tool_args)

                # Record for audit
                record = ToolCallRecord(
                    name=tool_name,
                    input=tool_args,
                    output=result.data if result.success else {"error": result.error},
                )
                tool_call_records.append(record)

                # Extract citations from result
                if result.success and result.citations:
                    citations.extend(
                        Citation(
                            source=c.get("source", tool_name),
                            content=c.get("content", ""),
                            metadata=c.get("metadata"),
                        )
                        for c in result.citations
                    )

                # Add tool result to messages
                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": json.dumps(result.data if result.success else {"error": result.error}),
                })

        # If we hit max iterations
        return OrchestratorResult(
            content="I encountered an issue processing your request. Please try again or contact support.",
            citations=citations,
            tool_calls=tool_call_records,
        )

    def _build_messages(
        self, message: str, history: list[dict[str, str]]
    ) -> list[dict[str, Any]]:
        """Build the message list for the API call."""
        messages: list[dict[str, Any]] = [
            {
                "role": "system",
                "content": SYSTEM_PROMPT.format(
                    tenant_name="Demo Shop",  # TODO: load from tenant config
                    tenant_id=self.tenant_id,
                    user_id=self.user_id,
                ),
            }
        ]

        # Add history
        for msg in history:
            messages.append({
                "role": msg["role"],
                "content": msg["content"],
            })

        # Add current message
        messages.append({
            "role": "user",
            "content": message,
        })

        return messages
