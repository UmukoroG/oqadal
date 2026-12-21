# Oqadal Architecture

## Overview

Oqadal is an embeddable AI agent that answers customers' account questions with strict data isolation, exact math via code execution, and cited answers.

**Architecture:** Node.js API layer + Python agent runtime + React frontend

---

## Project Structure

```
oqadal/
├── packages/
│   ├── api/                    # Node.js/TypeScript API server
│   ├── agent/                  # Python agent runtime
│   ├── widget/                 # Embeddable chat widget
│   └── console/                # Admin console (React)
├── docker/                     # Docker configs
├── database/migrations/        # PostgreSQL migrations
├── mock-data/                  # Demo data for MVP
├── docs/                       # Documentation
└── scripts/                    # Migration and seeding scripts
```

---

## Components Built

### 1. API Server (`packages/api/`)

**Technology:** Node.js, Express, TypeScript

**Features:**
- JWT authentication with RS256/ES256 support
- Tenant isolation via row-level security
- WebSocket support for real-time chat
- RESTful endpoints for conversations, messages, admin

**Key Files:**
- `src/index.ts` - Entry point, Express app setup
- `src/identity/jwt.ts` - JWT validation, tenant key management
- `src/identity/middleware.ts` - Authentication middleware
- `src/routes/conversations.ts` - Conversation CRUD, message handling
- `src/routes/admin.ts` - Admin endpoints (analytics, connectors, audit)
- `src/websocket/index.ts` - Real-time chat via WebSocket
- `src/services/agent.ts` - Communication with Python agent

**API Endpoints:**
```
# Widget/User endpoints
POST /api/conversations          # Start new conversation
POST /api/conversations/:id/messages  # Send message
GET  /api/conversations/:id      # Get conversation history
POST /api/handoff/:id            # Trigger human handoff

# Admin endpoints (privacy-compliant - no conversation content)
GET  /api/admin/tenants/:id           # Tenant settings
GET  /api/admin/conversations/metrics # Aggregate metrics only
GET  /api/admin/analytics             # Dashboard metrics
POST /api/admin/connectors            # Configure connector
GET  /api/admin/connectors            # List connectors
GET  /api/admin/audit-log             # Security audit
```

---

### 2. Python Agent (`packages/agent/`)

**Technology:** Python 3.11, FastAPI, OpenAI API

**Features:**
- OpenAI function calling with ReAct pattern
- Multi-step planning and tool execution
- Guardrails for safety and grounding
- Sandboxed code execution

**Key Modules:**

#### Orchestrator (`agent/orchestrator/`)
- Main agent loop with tool calling
- Conversation context management
- Model-agnostic interface for future providers

#### Tools (`agent/tools/`)
- `sql.py` - Query transactions, calculate spending, get subscriptions
- `rag.py` - Search help documentation with embeddings
- `registry.py` - Tool registration and schema generation

**Available Tools:**
| Tool | Description |
|------|-------------|
| `query_transactions` | Query customer transaction history |
| `calculate_spending` | Calculate total spending (always use for math) |
| `get_subscriptions` | Get active subscriptions and payment dates |
| `get_account_balance` | Get current account balance |
| `query_orders` | Query order history |
| `get_order_tracking` | Get shipping/tracking information |
| `search_help_docs` | Search help documentation (RAG) |

#### Guardrails (`agent/guardrails/`)
- Topic filtering (blocked topics per tenant)
- Grounding checks (verify claims against tool results)
- Sensitive data masking (card numbers, SSN)
- Escalation detection (complaints, threats)
- Jailbreak prevention

#### Sandbox (`agent/sandbox/`)
- Isolated Python execution environment
- Safe arithmetic operations
- Time and memory limits
- Restricted builtins (no imports, no network)

#### Connectors (`agent/connectors/`)
- `stripe_mock.py` - Demo Stripe data (transactions, subscriptions, balance)
- `shopify_mock.py` - Demo Shopify data (orders, tracking, returns)

---

### 3. Chat Widget (`packages/widget/`)

**Technology:** React 18, TypeScript, Vite

**Features:**
- Lightweight (~50KB bundled)
- Customizable theming (colors, fonts, branding)
- Responsive design (mobile-friendly)
- Accessibility (ARIA, keyboard navigation)
- Real-time streaming via WebSocket

**Components:**
- `Widget.tsx` - Main widget container
- `ChatWindow.tsx` - Chat interface with messages
- `MessageBubble.tsx` - Individual message display with citations
- `WidgetButton.tsx` - Floating action button
- `TypingIndicator.tsx` - Animated typing dots

**Integration API:**
```javascript
Oqadal.init({
  workspace: "demo-shop",
  userToken: "jwt...",
  theme: {
    primaryColor: "#1F4E79",
    name: "Demo Assistant"
  },
  locale: "en-CA",
  greeting: "Hi! How can I help you?",
  suggestedQuestions: [
    "Where is my order?",
    "How much did I spend this month?"
  ]
});

Oqadal.open();
Oqadal.close();
Oqadal.on('handoff', callback);
```

---

### 4. Admin Console (`packages/console/`)

**Technology:** React 18, TypeScript, Vite, React Router, SWR

**Privacy-Compliant Design:**
The admin console does NOT provide access to customer conversation content.
This design ensures security and compliance - admins can only view aggregate
metrics and analytics, never individual customer messages.

**Pages:**
| Page | Description |
|------|-------------|
| Dashboard | Key metrics, conversation stats, tool usage |
| Metrics | Conversation volume, status breakdown, handoff rates |
| Connectors | Add/configure data sources |
| Rules | Topic policies, disclaimers, escalation triggers |
| Widget | Branding, embed code generator |
| Settings | Tenant config, API keys, team members |

---

### 5. Database Schema (`database/migrations/`)

**Technology:** PostgreSQL 16 with pgvector extension

**Tables:**
| Table | Purpose |
|-------|---------|
| `tenants` | Business accounts, settings, widget config |
| `tenant_users` | Admin users for console access |
| `conversations` | Chat sessions with end users |
| `messages` | Individual messages (user, assistant, system) |
| `tool_calls` | Audit log of every tool invocation |
| `connectors` | Configured data source connections |
| `documents` | Uploaded documents for RAG |
| `document_chunks` | Embedded document passages (pgvector) |
| `rules` | Per-tenant policies and guardrails |
| `audit_log` | Immutable security audit trail |

**Security:**
- Row-level security (RLS) for tenant isolation
- `current_tenant_id()` and `current_user_id()` functions
- Automatic `updated_at` triggers

---

### 6. Docker Configuration (`docker/`)

**Services:**
| Service | Port | Description |
|---------|------|-------------|
| postgres | 5432 | PostgreSQL with pgvector |
| api | 3000 | Node.js API server |
| agent | 8000 | Python agent runtime |
| console | 3001 | Admin console (dev server) |
| widget | 3002 | Widget demo page |

---

## Mock Data

**Stripe Mock Connector:**
- 100+ transactions per user (Uber, Netflix, Amazon, etc.)
- Subscriptions with next payment dates
- Account balance with available/pending amounts

**Shopify Mock Connector:**
- 15+ orders per user with realistic products
- Shipping tracking with carrier info
- Order statuses (pending, shipped, delivered)

---

## Example Queries

The agent can answer questions like:
- "How much did I spend on Uber this year?"
- "Where is my order #12345?"
- "When is my next payment due?"
- "What's my current balance?"
- "Show my last 5 transactions"
- "Has my refund been processed?"

---

## Security Considerations

1. **Tenant Isolation**
   - Row-level security at database level
   - JWT tokens with tenant_id claim
   - Public key validation per tenant

2. **Data Protection**
   - Sensitive data masking before LLM context
   - Parameterized SQL queries
   - No direct database access from agent

3. **Privacy-Compliant Admin Access**
   - Admin console shows ONLY aggregate metrics
   - No access to customer conversation content
   - Protects end-user privacy and ensures compliance
   - Metrics include: volume trends, status breakdown, handoff rates

4. **Safety**
   - Grounding checks (verify claims against tool results)
   - No AI arithmetic (numbers must come from tools)
   - Jailbreak prevention patterns
   - Escalation detection for handoff

5. **Audit**
   - Full audit trail of all tool calls
   - Immutable audit_log table
   - Tool usage analytics (no content exposure)

---

## Getting Started

```bash
# Start all services
cd docker && docker-compose up

# Or run individually:
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

**Ports:**
- API: http://localhost:3000
- Agent: http://localhost:8000
- Console: http://localhost:3001
- Widget Demo: http://localhost:3002/demo.html

---

## Environment Variables

**API Server:**
```
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/oqadal
AGENT_URL=http://localhost:8000
JWT_SECRET=dev-secret-change-me
CORS_ORIGINS=http://localhost:3001,http://localhost:3002
```

**Python Agent:**
```
OPENAI_API_KEY=sk-your-key-here
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/oqadal
```
