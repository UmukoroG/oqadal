-- Demo Tenant Seed Data

-- Demo tenant
INSERT INTO tenants (id, name, slug, settings, widget_config)
VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    'Demo Shop',
    'demo-shop',
    '{
        "timezone": "America/Toronto",
        "currency": "CAD",
        "features": {
            "rag_enabled": true,
            "handoff_enabled": true
        }
    }',
    '{
        "theme": {
            "primary_color": "#1F4E79",
            "name": "Demo Assistant",
            "logo_url": null
        },
        "locale": "en-CA",
        "greeting": "Hi! I can help you with your orders, payments, and account questions.",
        "suggested_questions": [
            "Where is my order?",
            "How much did I spend this month?",
            "When is my next payment due?"
        ]
    }'
) ON CONFLICT (slug) DO NOTHING;

-- Demo admin user
INSERT INTO tenant_users (id, tenant_id, email, name, role)
VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@demo.local',
    'Demo Admin',
    'admin'
) ON CONFLICT DO NOTHING;

-- Mock Stripe connector
INSERT INTO connectors (id, tenant_id, type, name, config, enabled)
VALUES (
    '550e8400-e29b-41d4-a716-446655440010',
    '550e8400-e29b-41d4-a716-446655440000',
    'stripe',
    'Stripe (Demo)',
    '{
        "mode": "mock",
        "data_path": "stripe/"
    }',
    true
) ON CONFLICT DO NOTHING;

-- Mock Shopify connector
INSERT INTO connectors (id, tenant_id, type, name, config, enabled)
VALUES (
    '550e8400-e29b-41d4-a716-446655440011',
    '550e8400-e29b-41d4-a716-446655440000',
    'shopify',
    'Shopify (Demo)',
    '{
        "mode": "mock",
        "data_path": "shopify/"
    }',
    true
) ON CONFLICT DO NOTHING;

-- Demo rules
INSERT INTO rules (tenant_id, type, name, config, priority)
VALUES
    (
        '550e8400-e29b-41d4-a716-446655440000',
        'topic_filter',
        'No competitor discussions',
        '{"blocked_topics": ["competitor pricing", "switch providers"]}',
        10
    ),
    (
        '550e8400-e29b-41d4-a716-446655440000',
        'disclaimer',
        'Financial disclaimer',
        '{"trigger_topics": ["payment", "charge", "refund"], "text": "For official billing records, please check your account dashboard."}',
        5
    ),
    (
        '550e8400-e29b-41d4-a716-446655440000',
        'escalation',
        'Complaint detection',
        '{"triggers": ["speak to manager", "file complaint", "legal action"], "action": "handoff"}',
        20
    )
ON CONFLICT DO NOTHING;
