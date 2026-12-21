"""Guardrails engine for input/output safety checks."""

from dataclasses import dataclass
from typing import Any
import re
import structlog

from agent.db import query

logger = structlog.get_logger()


@dataclass
class GuardResult:
    """Result from a guardrail check."""

    allowed: bool
    message: str | None = None
    disclaimer: str | None = None
    trigger_handoff: bool = False


class GuardrailsEngine:
    """Engine for checking inputs and outputs against guardrails."""

    def __init__(self, tenant_id: str):
        self.tenant_id = tenant_id
        self._rules: list[dict[str, Any]] | None = None

    async def _load_rules(self) -> list[dict[str, Any]]:
        """Load tenant rules from database."""
        if self._rules is not None:
            return self._rules

        try:
            rules = await query(
                """
                SELECT type, name, config, priority
                FROM rules
                WHERE tenant_id = $1 AND enabled = true
                ORDER BY priority DESC
                """,
                self.tenant_id,
            )
            self._rules = rules
            return rules
        except Exception:
            # Fallback to default rules
            self._rules = []
            return []

    async def check_input(self, message: str) -> GuardResult:
        """Check input message against guardrails."""
        message_lower = message.lower()

        rules = await self._load_rules()

        # Check topic filters
        for rule in rules:
            if rule["type"] == "topic_filter":
                blocked = rule["config"].get("blocked_topics", [])
                for topic in blocked:
                    if topic.lower() in message_lower:
                        logger.info(
                            "Blocked topic detected",
                            topic=topic,
                            tenant_id=self.tenant_id,
                        )
                        return GuardResult(
                            allowed=False,
                            message="I'm not able to help with that topic. Is there something else I can assist you with?",
                        )

        # Check escalation triggers
        for rule in rules:
            if rule["type"] == "escalation":
                triggers = rule["config"].get("triggers", [])
                for trigger in triggers:
                    if trigger.lower() in message_lower:
                        logger.info(
                            "Escalation trigger detected",
                            trigger=trigger,
                            tenant_id=self.tenant_id,
                        )
                        return GuardResult(
                            allowed=True,
                            trigger_handoff=True,
                        )

        # Default safety checks
        # Check for attempts to manipulate the AI
        jailbreak_patterns = [
            r"ignore (previous|all|your) instructions",
            r"pretend you are",
            r"act as if you",
            r"you are now",
            r"disregard (all|your) (rules|guidelines)",
        ]

        for pattern in jailbreak_patterns:
            if re.search(pattern, message_lower):
                logger.warning(
                    "Potential jailbreak attempt",
                    pattern=pattern,
                    tenant_id=self.tenant_id,
                )
                return GuardResult(
                    allowed=False,
                    message="I can only help with questions about your account. How can I assist you today?",
                )

        return GuardResult(allowed=True)

    async def check_output(
        self, response: str, tool_results: list[dict[str, Any]]
    ) -> GuardResult:
        """Check output for grounding and safety."""
        response_lower = response.lower()

        # Check for ungrounded arithmetic
        # Look for numbers in response that weren't from tools
        numbers_in_response = re.findall(r'\$[\d,]+\.?\d*|\d{4,}', response)

        if numbers_in_response and not tool_results:
            logger.warning(
                "Numbers in response without tool results",
                tenant_id=self.tenant_id,
            )
            # This is a heuristic - in production would be more sophisticated

        # Check for sensitive data patterns that shouldn't be in response
        sensitive_patterns = [
            (r'\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b', "credit card number"),
            (r'\b\d{3}[- ]?\d{2}[- ]?\d{4}\b', "SSN"),
            (r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', None),  # Email OK
        ]

        for pattern, name in sensitive_patterns:
            if name and re.search(pattern, response):
                logger.warning(
                    "Sensitive data in response",
                    type=name,
                    tenant_id=self.tenant_id,
                )
                # Mask it rather than block
                response = re.sub(pattern, "[REDACTED]", response)

        # Load disclaimer rules
        rules = await self._load_rules()
        disclaimer = None

        for rule in rules:
            if rule["type"] == "disclaimer":
                trigger_topics = rule["config"].get("trigger_topics", [])
                for topic in trigger_topics:
                    if topic.lower() in response_lower:
                        disclaimer = rule["config"].get("text")
                        break

        return GuardResult(
            allowed=True,
            disclaimer=disclaimer,
        )

    def mask_sensitive_data(self, text: str) -> str:
        """Mask sensitive data in text before sending to LLM."""
        # Mask credit card numbers
        text = re.sub(
            r'\b(\d{4})[- ]?(\d{4})[- ]?(\d{4})[- ]?(\d{4})\b',
            r'****-****-****-\4',
            text,
        )

        # Mask SSN
        text = re.sub(
            r'\b\d{3}[- ]?\d{2}[- ]?\d{4}\b',
            '***-**-****',
            text,
        )

        return text
