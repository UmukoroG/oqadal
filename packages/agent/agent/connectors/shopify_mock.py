"""Mock Shopify connector with demo data."""

from typing import Any
from datetime import datetime, timedelta
import random
import hashlib


class MockShopifyConnector:
    """Mock Shopify connector for demo purposes."""

    def __init__(self, tenant_id: str, user_id: str):
        self.tenant_id = tenant_id
        self.user_id = user_id
        self._seed = int(hashlib.md5(user_id.encode()).hexdigest()[:8], 16)
        random.seed(self._seed)
        self._orders = self._generate_orders()

    def _generate_orders(self) -> list[dict[str, Any]]:
        """Generate realistic demo orders."""
        products = [
            ("Premium Headphones", 149.99),
            ("Wireless Mouse", 49.99),
            ("USB-C Hub", 79.99),
            ("Laptop Stand", 89.99),
            ("Mechanical Keyboard", 129.99),
            ("Webcam HD", 69.99),
            ("Monitor Light Bar", 59.99),
            ("Desk Mat XL", 39.99),
            ("Cable Management Kit", 24.99),
            ("Ergonomic Wrist Rest", 29.99),
        ]

        statuses = ["pending", "shipped", "delivered", "delivered", "delivered"]
        carriers = ["Canada Post", "UPS", "FedEx", "Purolator"]

        orders = []
        today = datetime.now()

        for i in range(15):
            days_ago = random.randint(1, 90)
            order_date = today - timedelta(days=days_ago)

            # Pick 1-3 items
            num_items = random.randint(1, 3)
            items = random.sample(products, num_items)

            subtotal = sum(item[1] for item in items)
            tax = round(subtotal * 0.13, 2)
            shipping = 9.99 if subtotal < 75 else 0.00
            total = round(subtotal + tax + shipping, 2)

            status = random.choice(statuses)

            # Older orders more likely to be delivered
            if days_ago > 14:
                status = "delivered"
            elif days_ago > 7:
                status = random.choice(["shipped", "delivered"])
            elif days_ago > 3:
                status = random.choice(["pending", "shipped"])
            else:
                status = "pending"

            # Generate tracking
            tracking = None
            if status in ["shipped", "delivered"]:
                carrier = random.choice(carriers)
                tracking = {
                    "carrier": carrier,
                    "tracking_number": f"{carrier[:3].upper()}{random.randint(100000000, 999999999)}",
                    "status": "Delivered" if status == "delivered" else "In Transit",
                    "estimated_delivery": (order_date + timedelta(days=random.randint(3, 7))).strftime("%Y-%m-%d"),
                    "last_update": (today - timedelta(days=random.randint(0, 2))).strftime("%Y-%m-%d %H:%M"),
                }

                if status == "delivered":
                    tracking["delivered_at"] = (order_date + timedelta(days=random.randint(3, 7))).strftime("%Y-%m-%d")
                    tracking["location"] = "Delivered to front door"
                else:
                    tracking["location"] = random.choice([
                        "In transit to local facility",
                        "At local distribution center",
                        "Out for delivery",
                        "In transit",
                    ])

            order = {
                "id": f"ORD-{self._seed % 10000:04d}-{i + 1:03d}",
                "order_number": f"#{(self._seed % 10000) * 100 + i + 1}",
                "date": order_date.strftime("%Y-%m-%d"),
                "status": status,
                "items": [
                    {"name": name, "price": price, "quantity": 1}
                    for name, price in items
                ],
                "subtotal": subtotal,
                "tax": tax,
                "shipping": shipping,
                "total": total,
                "currency": "CAD",
                "shipping_address": {
                    "city": "Toronto",
                    "province": "ON",
                    "country": "Canada",
                },
                "tracking": tracking,
            }

            orders.append(order)

        # Sort by date descending
        orders.sort(key=lambda x: x["date"], reverse=True)
        return orders

    async def get_orders(
        self,
        status: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        limit: int = 10,
    ) -> list[dict[str, Any]]:
        """Get customer orders."""
        filtered = self._orders.copy()

        if status:
            filtered = [o for o in filtered if o["status"] == status]

        if start_date:
            filtered = [o for o in filtered if o["date"] >= start_date]

        if end_date:
            filtered = [o for o in filtered if o["date"] <= end_date]

        # Return summary without tracking details
        return [
            {
                "id": o["id"],
                "order_number": o["order_number"],
                "date": o["date"],
                "status": o["status"],
                "total": o["total"],
                "item_count": len(o["items"]),
                "items": [item["name"] for item in o["items"]],
            }
            for o in filtered[:limit]
        ]

    async def get_order(self, order_id: str) -> dict[str, Any] | None:
        """Get a specific order by ID."""
        # Match by ID or order number
        for order in self._orders:
            if order["id"] == order_id or order["order_number"] == order_id or order["order_number"] == f"#{order_id}":
                return order
        return None

    async def get_tracking(self, order_id: str) -> dict[str, Any] | None:
        """Get tracking info for an order."""
        order = await self.get_order(order_id)
        if not order:
            return None

        tracking = order.get("tracking")
        if not tracking:
            return {
                "status": "pending",
                "message": "Order is being prepared and hasn't shipped yet.",
            }

        return tracking

    async def calculate_order_total(
        self,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> dict[str, Any]:
        """Calculate total order value."""
        filtered = self._orders.copy()

        if start_date:
            filtered = [o for o in filtered if o["date"] >= start_date]

        if end_date:
            filtered = [o for o in filtered if o["date"] <= end_date]

        total = sum(o["total"] for o in filtered)

        return {
            "total": round(total, 2),
            "order_count": len(filtered),
            "currency": "CAD",
        }
