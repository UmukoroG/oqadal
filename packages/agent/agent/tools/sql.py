"""SQL-based tools for querying customer data."""

from typing import Any
from datetime import datetime, date
from agent.tools.registry import ToolResult
from agent.connectors import get_connector


class SQLTool:
    """Tools for querying structured customer data."""

    def __init__(self, tenant_id: str, user_id: str):
        self.tenant_id = tenant_id
        self.user_id = user_id

    async def query_transactions(
        self,
        merchant_name: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        limit: int = 10,
    ) -> ToolResult:
        """Query customer transactions."""
        connector = get_connector("stripe", self.tenant_id, self.user_id)

        limit = min(limit, 50)

        transactions = await connector.get_transactions(
            merchant_name=merchant_name,
            start_date=start_date,
            end_date=end_date,
            limit=limit,
        )

        return ToolResult(
            success=True,
            data={
                "transactions": transactions,
                "count": len(transactions),
            },
            citations=[
                {
                    "source": "Stripe",
                    "content": f"Found {len(transactions)} transactions",
                    "metadata": {"type": "transaction_query"},
                }
            ],
        )

    async def calculate_spending(
        self,
        merchant_name: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        category: str | None = None,
    ) -> ToolResult:
        """Calculate total spending for a customer."""
        connector = get_connector("stripe", self.tenant_id, self.user_id)

        result = await connector.calculate_spending(
            merchant_name=merchant_name,
            start_date=start_date,
            end_date=end_date,
            category=category,
        )

        # Format for citation
        period = ""
        if start_date and end_date:
            period = f" from {start_date} to {end_date}"
        elif start_date:
            period = f" since {start_date}"
        elif end_date:
            period = f" until {end_date}"

        merchant_filter = f" at {merchant_name}" if merchant_name else ""

        return ToolResult(
            success=True,
            data=result,
            citations=[
                {
                    "source": "Stripe",
                    "content": f"Total spending{merchant_filter}{period}: ${result['total']:.2f} ({result['transaction_count']} transactions)",
                    "metadata": {
                        "type": "spending_calculation",
                        "total": result["total"],
                        "count": result["transaction_count"],
                    },
                }
            ],
        )

    async def get_subscriptions(self) -> ToolResult:
        """Get customer subscriptions."""
        connector = get_connector("stripe", self.tenant_id, self.user_id)

        subscriptions = await connector.get_subscriptions()

        return ToolResult(
            success=True,
            data={
                "subscriptions": subscriptions,
                "count": len(subscriptions),
            },
            citations=[
                {
                    "source": "Stripe",
                    "content": f"Found {len(subscriptions)} active subscription(s)",
                    "metadata": {"type": "subscriptions"},
                }
            ],
        )

    async def get_account_balance(self) -> ToolResult:
        """Get customer account balance."""
        connector = get_connector("stripe", self.tenant_id, self.user_id)

        balance = await connector.get_balance()

        return ToolResult(
            success=True,
            data=balance,
            citations=[
                {
                    "source": "Stripe",
                    "content": f"Account balance: ${balance['available']:.2f} available, ${balance['pending']:.2f} pending",
                    "metadata": {"type": "balance"},
                }
            ],
        )

    async def query_orders(
        self,
        order_id: str | None = None,
        status: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        limit: int = 10,
    ) -> ToolResult:
        """Query customer orders."""
        connector = get_connector("shopify", self.tenant_id, self.user_id)

        limit = min(limit, 50)

        if order_id:
            order = await connector.get_order(order_id)
            if order:
                return ToolResult(
                    success=True,
                    data={"order": order},
                    citations=[
                        {
                            "source": "Shopify",
                            "content": f"Order {order_id}: {order['status']}",
                            "metadata": {"type": "order", "order_id": order_id},
                        }
                    ],
                )
            else:
                return ToolResult(
                    success=True,
                    data={"order": None, "message": f"Order {order_id} not found"},
                    citations=[],
                )

        orders = await connector.get_orders(
            status=status,
            start_date=start_date,
            end_date=end_date,
            limit=limit,
        )

        return ToolResult(
            success=True,
            data={
                "orders": orders,
                "count": len(orders),
            },
            citations=[
                {
                    "source": "Shopify",
                    "content": f"Found {len(orders)} orders",
                    "metadata": {"type": "order_query"},
                }
            ],
        )

    async def get_order_tracking(self, order_id: str) -> ToolResult:
        """Get order tracking information."""
        connector = get_connector("shopify", self.tenant_id, self.user_id)

        tracking = await connector.get_tracking(order_id)

        if not tracking:
            return ToolResult(
                success=True,
                data={"tracking": None, "message": f"No tracking info for order {order_id}"},
                citations=[],
            )

        return ToolResult(
            success=True,
            data={"tracking": tracking},
            citations=[
                {
                    "source": "Shopify",
                    "content": f"Order {order_id}: {tracking['status']} - {tracking.get('location', 'In transit')}",
                    "metadata": {"type": "tracking", "order_id": order_id},
                }
            ],
        )
