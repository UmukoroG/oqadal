"""Mock Stripe connector with demo data."""

from typing import Any
from datetime import datetime, timedelta
import random
import hashlib


class MockStripeConnector:
    """Mock Stripe connector for demo purposes."""

    def __init__(self, tenant_id: str, user_id: str):
        self.tenant_id = tenant_id
        self.user_id = user_id
        self._seed = int(hashlib.md5(user_id.encode()).hexdigest()[:8], 16)
        random.seed(self._seed)
        self._transactions = self._generate_transactions()
        self._subscriptions = self._generate_subscriptions()

    def _generate_transactions(self) -> list[dict[str, Any]]:
        """Generate realistic demo transactions."""
        merchants = [
            ("Uber", "Transportation", 15.00, 45.00),
            ("Netflix", "Entertainment", 15.99, 15.99),
            ("Amazon", "Shopping", 20.00, 200.00),
            ("Starbucks", "Food & Drink", 5.00, 15.00),
            ("Spotify", "Entertainment", 9.99, 9.99),
            ("DoorDash", "Food & Drink", 20.00, 60.00),
            ("Apple", "Technology", 0.99, 299.00),
            ("Walmart", "Shopping", 30.00, 150.00),
            ("Shell Gas", "Transportation", 40.00, 80.00),
            ("Whole Foods", "Groceries", 50.00, 150.00),
        ]

        transactions = []
        today = datetime.now()

        # Generate ~100 transactions over past year
        for i in range(100):
            days_ago = random.randint(0, 365)
            date = today - timedelta(days=days_ago)

            merchant, category, min_amt, max_amt = random.choice(merchants)
            amount = round(random.uniform(min_amt, max_amt), 2)

            transactions.append({
                "id": f"txn_{self._seed}_{i:04d}",
                "amount": amount,
                "currency": "CAD",
                "merchant_name": merchant,
                "category": category,
                "date": date.strftime("%Y-%m-%d"),
                "status": "completed",
                "description": f"Payment to {merchant}",
            })

        # Sort by date descending
        transactions.sort(key=lambda x: x["date"], reverse=True)
        return transactions

    def _generate_subscriptions(self) -> list[dict[str, Any]]:
        """Generate demo subscriptions."""
        today = datetime.now()
        next_month = today + timedelta(days=30)

        return [
            {
                "id": f"sub_{self._seed}_001",
                "product_name": "Premium Plan",
                "amount": 49.99,
                "currency": "CAD",
                "interval": "month",
                "status": "active",
                "current_period_start": today.strftime("%Y-%m-%d"),
                "current_period_end": next_month.strftime("%Y-%m-%d"),
                "next_payment_date": next_month.strftime("%Y-%m-%d"),
            },
        ]

    async def get_transactions(
        self,
        merchant_name: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        limit: int = 10,
    ) -> list[dict[str, Any]]:
        """Get customer transactions."""
        filtered = self._transactions.copy()

        if merchant_name:
            merchant_lower = merchant_name.lower()
            filtered = [
                t for t in filtered
                if merchant_lower in t["merchant_name"].lower()
            ]

        if start_date:
            filtered = [t for t in filtered if t["date"] >= start_date]

        if end_date:
            filtered = [t for t in filtered if t["date"] <= end_date]

        return filtered[:limit]

    async def calculate_spending(
        self,
        merchant_name: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        category: str | None = None,
    ) -> dict[str, Any]:
        """Calculate total spending."""
        filtered = self._transactions.copy()

        if merchant_name:
            merchant_lower = merchant_name.lower()
            filtered = [
                t for t in filtered
                if merchant_lower in t["merchant_name"].lower()
            ]

        if category:
            category_lower = category.lower()
            filtered = [
                t for t in filtered
                if category_lower in t["category"].lower()
            ]

        if start_date:
            filtered = [t for t in filtered if t["date"] >= start_date]

        if end_date:
            filtered = [t for t in filtered if t["date"] <= end_date]

        total = sum(t["amount"] for t in filtered)

        # Group by merchant
        by_merchant: dict[str, float] = {}
        for t in filtered:
            name = t["merchant_name"]
            by_merchant[name] = by_merchant.get(name, 0) + t["amount"]

        # Group by category
        by_category: dict[str, float] = {}
        for t in filtered:
            cat = t["category"]
            by_category[cat] = by_category.get(cat, 0) + t["amount"]

        return {
            "total": round(total, 2),
            "transaction_count": len(filtered),
            "currency": "CAD",
            "by_merchant": {k: round(v, 2) for k, v in sorted(by_merchant.items(), key=lambda x: -x[1])[:5]},
            "by_category": {k: round(v, 2) for k, v in sorted(by_category.items(), key=lambda x: -x[1])},
        }

    async def get_subscriptions(self) -> list[dict[str, Any]]:
        """Get customer subscriptions."""
        return self._subscriptions

    async def get_balance(self) -> dict[str, Any]:
        """Get customer account balance."""
        # Random balance for demo
        random.seed(self._seed)
        available = round(random.uniform(0, 100), 2)
        pending = round(random.uniform(0, 50), 2)

        return {
            "available": available,
            "pending": pending,
            "currency": "CAD",
            "credits": 0.0,
            "outstanding": 0.0,
        }
