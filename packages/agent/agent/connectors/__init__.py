"""Data source connectors."""

from typing import Protocol, Any
from agent.connectors.stripe_mock import MockStripeConnector
from agent.connectors.shopify_mock import MockShopifyConnector


class Connector(Protocol):
    """Protocol for data connectors."""

    tenant_id: str
    user_id: str


_connectors: dict[str, type] = {
    "stripe": MockStripeConnector,
    "shopify": MockShopifyConnector,
}


def get_connector(connector_type: str, tenant_id: str, user_id: str) -> Any:
    """Get a connector instance by type."""
    connector_class = _connectors.get(connector_type)
    if not connector_class:
        raise ValueError(f"Unknown connector type: {connector_type}")
    return connector_class(tenant_id, user_id)


def register_connector(name: str, connector_class: type) -> None:
    """Register a custom connector."""
    _connectors[name] = connector_class
