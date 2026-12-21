# Prairiestack — Oqadal: Admin & Tenant Console Design Specification
**Product:** Oqadal (User-Scoped AI Account Agent Infrastructure)  
**Module:** Tenant Workspace Console & Platform Super-Admin Console  
**Version:** 1.0  
**Date:** December 2026  

---

## 1. Overview & Dual-Console Architecture
Oqadal operates with two distinct, strictly isolated control planes built on a shared Next.js + TypeScript design system:

1. **Tenant Workspace Console (`app.oqadal.com/w/[workspaceSlug]`):** Used by client businesses (Head of Support, Product Managers, Engineers, Compliance Officers) to configure connectors, edit the semantic layer, set guardrails, brand the embeddable widget, test in a sandbox, and review audit logs.
2. **Prairiestack Platform Super-Admin Console (`admin.oqadal.com`):** Used internally by Prairiestack operators to provision tenants, enforce regional data residency (`ca-central-1` vs. `us-east-1`), manage connector templates, monitor cross-tenant isolation probes, track LLM unit economics, and control feature flags.

### Core UX & Engineering Principles
* **Zero Cross-Tenant Leakage by Design:** Tenant console APIs require an active workspace session bound to `tenant_id` and Postgres Row-Level Security (RLS). Super-Admin impersonation is read-only by default, requires a written support ticket reason, and writes to an immutable audit ledger.
* **No-Code First, Code-Ready Escape Hatches:** Non-technical CX leads can map fields and set rules via visual forms, while engineers can inspect generated SQL/YAML semantic schemas, upload OpenAPI specs, and rotate JWT signing keys.
* **Live Verification Loops:** Every configuration change (semantic layer edit, guardrail rule, connector mapping) triggers an instant inline test or runs against the workspace's automated Evaluation Suite before publishing to production.

---

## 2. Visual Design System & Layout Shell

### 2.1 Color Tokens & Typography
Consistent with Oqadal's high-trust financial infrastructure aesthetic:

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAF9` | Main application background (Warm Stone) |
| `--bg-surface` | `#FFFFFF` | Cards, data tables, drawers, modal surfaces |
| `--bg-sidebar` | `#F5F5F4` | Left navigation rail with `1px solid #E7E5E4` right border |
| `--border-default` | `#E7E5E4` | Card borders, table dividers, input outlines |
| `--text-primary` | `#1C1917` | Headings, primary table values, active nav items |
| `--text-secondary` | `#57534E` | Descriptions, helper text, inactive nav items |
| `--brand-primary` | `#14532D` | Primary CTAs (`Save`, `Publish`, `Add Connector`), active indicators |
| `--brand-hover` | `#0F3F22` | Hover state for primary buttons |
| `--status-safe` | `#15803D` / `#DCFCE7` | Verified connections, passed evals, read-only tools |
| `--status-warn` | `#B45309` / `#FEF3C7` | Medium-risk write actions, schema drift warnings |
| `--status-danger` | `#B91C1C` / `#FEE2E2` | High-risk actions, failed cross-tenant probes, revoked keys |
| `--font-sans` | `Inter` / `Plus Jakarta Sans` | UI headings, navigation, form controls |
| `--font-mono` | `JetBrains Mono` | SQL queries, JWT claims, `tenant_id`, API payloads, citations |

### 2.2 Global Application Shell
* **Left Navigation Sidebar (`240px` fixed, collapsible to `64px`):**
  * Top: Workspace Switcher + Environment Pill (`Sandbox` in Amber vs. `Production` in Forest Green).
  * Middle: Grouped domain navigation items.
  * Bottom: Usage meter (Monthly Active End Users & Resolved Conversations) + User Profile / Role badge.
* **Top Utility Bar (`56px` height):**
  * Breadcrumb path (`Workspace > Connections > Stripe`).
  * Global Quick-Test Drawer trigger (`Test Agent ⌘K`)—opens a slide-over live chat widget scoped to a selectable test user ID so admins can verify changes from any screen.
  * `Publish Changes` button with diff counter when draft configuration changes are pending.

---

## 3. Tenant Workspace Console: Screen-by-Screen Specification

### 3.1 Dashboard & Deflection Analytics (`/overview`)
* **Purpose:** Prove ROI immediately to CX and product buyers.
* **Top KPI Cards (4-column grid):**
  1. **Resolution (Deflection) Rate:** % of conversations resolved without human handoff or 48h repeat contact (target benchmark badge: `40–60%`).
  2. **Estimated Support Cost Saved:** `Resolved Conversations × Tenant Cost-Per-Contact` (configurable input).
  3. **Numeric Answer Accuracy:** % of audited/evaluated responses verified accurate against source records (`98%+` target).
  4. **Median Time to First Answer:** Latency breakdown (Identity + Tool Query + Computation Sandbox + LLM).
* **Charts & Insights:**
  * Stacked bar chart: *Resolved by Oqadal* vs. *Handed Off to Human* over time.
  * **Top Unanswered / Escalated Question Clusters:** Actionable list showing gaps in connectors or policy documents (e.g., *"142 users asked about international wire fees — Connect Wire API or upload Fee Schedule PDF"*).

### 3.2 Data Connections (`/connections`)
* **Purpose:** Configure the three integration modes (Pre-built Connectors, OpenAPI/MCP Specs, Read-Only Databases) and map user identity.
* **Views:**
  * **Active Sources Grid:** Displays connector cards (Stripe, Shopify, Postgres, OpenAPI, Document Store) with live health badge, last sync timestamp, and scoped permission level (`Read-Only` or `Read + Low/Med Write`).
  * **Add Connection Wizard (3-Step Modal/Page):**
    * *Step 1 — Credentials & Residency:* OAuth connect or encrypted secret input; confirms data stays in workspace region (`ca-central-1`).
    * *Step 2 — Identity Mapping (Critical Security Gate):* Visual mapper linking the JWT `sub` claim (`user_id`) to the exact foreign key column/field in the external system (e.g., `jwt.sub -> stripe.customer.metadata.app_user_id` or `orders.customer_id`). Includes a live "Test Lookup" input where the admin enters a test `user_id` and previews the single-user row returned.
    * *Step 3 — Sync & Cache Policy:* Choose real-time pass-through vs. scheduled sync for document indexing.

### 3.3 Semantic Layer & Tool Registry (`/semantic-layer`)
* **Purpose:** Translate raw database tables and API endpoints into clean, hallucination-proof business definitions and risk-rated tools.
* **Tab A: Tables & Metrics (Structured Queries):**
  * Left pane: Introspected tables/views from connected databases or SaaS schemas.
  * Right pane: Field editor allowing admins to:
    * Rename technical columns into plain business terms (e.g., `amt_cents` -> `Transaction Amount (CAD)`).
    * Define canonical SQL metrics (e.g., `Total Spend = SUM(amt_cents)/100 WHERE status = 'succeeded'`).
    * Toggle **Field Visibility & Masking:** `Visible to Agent`, `Masked (Last 4 only)`, or `Strictly Blocked` (never loaded into model context, e.g., SSN/SIN, password hashes).
* **Tab B: Document Knowledge Base (RAG):**
  * Upload or sync policy PDFs, terms of service, and fee schedules.
  * Tag documents as **Global Tenant Docs** (visible to all users of this tenant) or **Per-User Scoped Docs** (mapped via `user_id` metadata, e.g., individual insurance policy schedules or monthly statements).
* **Tab C: API Actions & Risk Matrix:**
  * Lists all write/mutation endpoints imported from OpenAPI/MCP or connectors.
  * Admin assigns a mandatory **Risk Tier** per action:
    * `Read` (Auto-execute)
    * `Low-Risk Write` (In-chat confirmation card)
    * `Medium-Risk Write` (In-chat confirmation + OTP step-up verification)
    * `High-Risk Write` (Creates human approval ticket; never auto-executed)

### 3.4 Guardrails, Industry Rules & Handoff (`/policies`)
* **Purpose:** Configure compliance boundaries, industry rule packs, and helpdesk escalation.
* **Sections:**
  * **Industry Rule Pack Selector:** Pre-built compliance templates (*E-Commerce/SaaS*, *Banking & Credit Unions*, *Insurance*, *Healthcare/Bookings*) that inject non-negotiable system constraints (e.g., *"Quote policy wording verbatim with citation; never opine on claim coverage"*).
  * **Topic Allow / Deny Lists:** Tag-based controls for forbidden topics (e.g., investment advice, legal disputes, competitor comparisons).
  * **Escalation & Helpdesk Handoff:** Configure triggers (user sentiment/frustration, confidence threshold `< 0.85`, explicit keywords, or high-risk action requests) and connect Zendesk, Intercom, Freshdesk, or Salesforce Service Cloud webhooks.

### 3.5 Widget Studio & SDK Setup (`/deploy`)
* **Purpose:** Brand the embeddable UI and issue JWT signing keys.
* **Split-Screen Layout:**
  * **Left Controls:** Brand primary color (`#14532D` default), logo upload, assistant display name, welcome message, starter prompt chips, supported locales (`en-CA`, `fr-CA`, `en-US`), and channel toggles (Web Widget, React/Mobile SDK, SMS/WhatsApp).
  * **Right Live Preview:** Interactive widget preview showing how numeric answers, source citation pills, and action confirmation cards render on desktop and mobile.
  * **Developer Credentials Drawer:** Generate/rotate RS256 public verification keys, copy the `<script>` embed snippet, and inspect sample JWT payloads (`sub`, `tenant`, `scope`, `exp`).

### 3.6 Conversation Inspector & Immutable Audit Log (`/conversations`)
* **Purpose:** Full transparency for compliance teams and debugging for engineers.
* **Master-Detail Split View:**
  * **Left List:** Filterable feed of sessions by status (`Resolved`, `Escalated`, `Action Confirmed`, `Flagged`), user ID, date range, or latency.
  * **Right Trace Inspector:**
    * Displays the full end-user chat transcript on the left.
    * Displays the **Execution Trace Timeline** on the right:
      1. `Identity Verified`: `user_id: usr_9821` (Token signature valid, `ca-central-1`).
      2. `Query Plan`: Generated SQL with platform-injected `WHERE user_id = 'usr_9821'`.
      3. `Computation Sandbox`: Python execution snippet + exact inputs/outputs.
      4. `Citations Attached`: Links to exact rows/PDF pages used.
      5. `Guardrail Check`: Passed (`0` PII leaks, `0` policy violations).
    * **One-Click "Promote to Eval" Button:** Converts any real conversation (especially corrected or flagged ones) into a permanent regression test case.

### 3.7 Automated Evaluation Suite (`/evaluations`)
* **Purpose:** Prevent regressions when prompts, models, or schemas change.
* **Features:**
  * Table of test cases pairing a `Test User ID` + `Question` with `Expected Numeric Output`, `Expected Tool Call`, and `Required Citation`.
  * Runs automatically before any configuration draft can be promoted from **Sandbox** to **Production**.

### 3.8 Team RBAC & Billing (`/settings`)
* **Roles:**
  * `Owner`: Full access, billing, key rotation, production publishing.
  * `Admin`: Connectors, semantic layer, guardrails, widget branding.
  * `Analyst / Reviewer`: Read-only access to analytics, conversation traces, and evaluation flagging (cannot view raw secrets or edit production rules).
* **Billing Tab:** Displays current plan tier (`Developer`, `Starter`, `Growth`, `Enterprise`), live counter of Monthly Active End Users (MAUs), resolved conversation count, and Stripe billing portal link.

---

## 4. Platform Super-Admin Console (`admin.oqadal.com`)

Built strictly for Prairiestack internal operations, security engineering, and enterprise onboarding.

### 4.1 Tenant Directory & Provisioning (`/tenants`)
* **Tenant Table:** Searchable list of all organizations with Plan Tier, Hosting Region (`ca-central-1` / `us-east-1`), Active End Users (30d), Resolution Rate, LLM Spend (30d), and Health Status.
* **Create / Provision Tenant Workflow:**
  * Assigns immutable `tenant_id` and slug.
  * Provisions isolated Postgres RLS schema, dedicated KMS encryption key, and vector namespace.
  * Sets hard rate limits (max tokens/min, sandbox CPU/memory caps, concurrent DB connections).

### 4.2 Security, Isolation Probes & Compliance Monitor (`/security`)
* **Cross-Tenant Isolation Canary Dashboard:** Live status of automated hourly penetration probes that attempt to query Tenant A's `user_id` using Tenant B's JWT or prompt-injection payloads. Any non-zero failure triggers an immediate PagerDuty/Slack alert and circuit-breaker lockout.
* **Data Residency & Key Audit:** Verifies regional storage compliance (PIPEDA / Quebec Law 25) and tracks customer-managed encryption key (CMEK) rotations.
* **Super-Admin Access Audit Log:** Immutable log of every internal Prairiestack staff login, tenant configuration inspection, or support action.

### 4.3 Model Router & Unit Economics (`/models-billing`)
* **Model-Agnostic Routing Matrix:** Configure which LLM providers (Anthropic, OpenAI, Azure OpenAI Canada, local/hosted open-weights) handle *Intent Planning*, *Answer Synthesis*, and *Guardrail Verification* globally or per-tenant.
* **Margin & Cost Telemetry:** Tracks average infrastructure + LLM token cost per resolved conversation against the `$0.25–$0.75` usage fee to ensure gross margins remain above the `70%+` target.

### 4.4 Global Connector & Industry Rule Pack Library (`/catalog`)
* Manage versioned connector templates (Stripe, Shopify, Plaid, Flinks, Guidewire) and publish updates to industry compliance rule packs without breaking existing tenant overrides.

---

## 5. Technical State & API Contract Summary

### 5.1 Draft vs. Published Configuration Versioning
Every tenant workspace maintains two configuration snapshots in PostgreSQL:
* `config_draft`: Editable via the Tenant Console UI or API. Tested in the Sandbox environment.
* `config_live`: Immutable versioned snapshot (`v1`, `v2`, `v3`...) served to production end-user widgets. Promoting `draft -> live` requires passing the workspace's active Evaluation Suite and supports instant 1-click rollback.

### 5.2 Core Console API Endpoints

```text
# Tenant Workspace Console APIs (Scoped by tenant_id via JWT + Postgres RLS)
GET    /api/v1/workspaces/:slug/analytics/summary
POST   /api/v1/workspaces/:slug/connections
POST   /api/v1/workspaces/:slug/connections/:id/test-identity
PUT    /api/v1/workspaces/:slug/semantic-layer
PUT    /api/v1/workspaces/:slug/policies
POST   /api/v1/workspaces/:slug/evaluations/run
POST   /api/v1/workspaces/:slug/publish
GET    /api/v1/workspaces/:slug/conversations/:id/trace

# Super-Admin Console APIs (Restricted to internal Prairiestack SSO + MFA)
GET    /api/v1/superadmin/tenants
POST   /api/v1/superadmin/tenants/provision
GET    /api/v1/superadmin/security/canary-status
GET    /api/v1/superadmin/telemetry/unit-economics
```
