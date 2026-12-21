# Prairiestack — Oqadal (AccountAgent)
**An AI agent for your customers and businesses**  
*Product, architecture and business documentation*

Lets every end user ask questions about their own account in plain language, and get accurate, cited answers, without calling customer service.

* **Brand / Product Name:** Oqadal *(formerly working name "AccountAgent")*
* **Parent Company:** Prairiestack
* **Author:** Godbless Umukoro
* **Version:** 1.0
* **Date:** December 2026

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [The Problem](#2-the-problem)
3. [The Solution](#3-the-solution)
4. [How It Works for the End User](#4-how-it-works-for-the-end-user)
5. [Product Architecture](#5-product-architecture)
6. [Integration: How a Business Plugs In](#6-integration-how-a-business-plugs-in)
7. [Admin Console for Businesses](#7-admin-console-for-businesses)
8. [Security, Privacy and Compliance](#8-security-privacy-and-compliance)
9. [Competitive Landscape](#9-competitive-landscape)
10. [Business Model and Pricing](#10-business-model-and-pricing)
11. [Go-to-Market Strategy](#11-go-to-market-strategy)
12. [Success Metrics](#12-success-metrics)
13. [MVP Scope and Roadmap](#13-mvp-scope-and-roadmap)
14. [Risks and Mitigations](#14-risks-and-mitigations)
15. [Validation Plan and Next Steps](#15-validation-plan-and-next-steps)

---

## 1. Executive Summary
**Oqadal** is a plug-and-play AI agent that businesses embed in their website, app or messaging channels. Once a customer is logged in, they can ask questions about their own account—such as *"How much did I spend on Uber this year?"*, *"When is my next payment due?"*, *"Where is my order?"* or *"What is my deductible?"*—and get an accurate answer drawn from that business's live systems.

The agent only ever sees the data belonging to the person asking. Every answer is cited, every number is calculated by code rather than guessed by the AI, and anything sensitive or complex is handed to a human with the full context attached.

* **The promise to businesses:** Fewer support calls, emails and tickets for routine account questions, answered instantly at any hour, in a branded experience that feels native to their product.
* **The model:** One shared engine (identity, query planning, safety, audit) plus a library of connectors for each industry's common systems (Stripe, Shopify, Plaid, Salesforce, Guidewire and others). New customers configure, rather than build.
* **In one sentence:** Oqadal turns *"call us to find out"* into *"just ask"*, safely, for every logged-in customer of any business.

### 1.1 Key Facts at a Glance

| Item | Summary |
| :--- | :--- |
| **Product** | Embeddable, white-label AI agent that answers end users' questions about their own account data, and can perform approved actions |
| **Buyer** | Head of customer support / CX, digital product lead, or CTO at the business |
| **End user** | The business's own customers (account holders, members, policyholders, shoppers, patients) |
| **Core value** | Deflects routine support contacts; improves customer experience; 24/7 availability |
| **Differentiator** | Strict per-user data isolation, exact math via SQL/code, cited answers, actions with confirmation, works over APIs as well as databases |
| **Go-to-market** | Horizontal platform, launched vertical-first: e-commerce and subscription businesses, then bookings/fitness, then regulated industries |
| **Revenue model** | Monthly platform fee by active end users, plus a per-resolved-conversation fee; paid setup for enterprise |

---

## 2. The Problem
A large share of customer service contacts are not complex problems. They are customers asking about facts the business already has in its systems: balances, statuses, dates, totals and policy details. The customer cannot find the answer themselves because it is buried in a portal, spread across screens, or requires a calculation the interface does not offer.

### 2.1 What This Costs Businesses
* **Support cost:** Every routine call or ticket has a direct handling cost (agent time, tooling, overhead). These questions are high-volume and repetitive.
* **Wait times and churn:** Customers wait on hold for answers that should take seconds. Slow service is a leading reason people switch providers.
* **After-hours gaps:** Most support teams are not staffed 24/7, but customers ask questions at all hours.
* **Agent burnout:** Skilled staff spend their day on lookups instead of problems that need judgement.

### 2.2 Why Existing Tools Do Not Solve It
* **FAQ chatbots** only know public help content. They cannot answer *"what is MY balance"* because they have no access to the individual's data.
* **Generic RAG platforms** put documents into one shared search index. Separating thousands or millions of users safely is hard to get right, and one missed filter is a data breach.
* **Vector search cannot do math.** *"How much did I spend on Uber this year"* requires filtering by merchant and date and summing amounts. Retrieval of text snippets gives wrong or made-up totals.
* **Identity pass-through friction:** Passing the user's identity through from the business's app into a third-party AI tool, securely, is an engineering project most teams avoid.
* **Enterprise vendors** exist for large banks (for example Kasisto, now part of Backbase, and Personetics) but they are priced and scoped for big institutions and single industries.
* **Embedded analytics vendors** (Knowi, WisdomAI, BlazeSQL, Sigma, Bold BI and others) offer *"ask your data"* chat, but they are built around dashboards and data warehouses, not around customer support, live APIs and taking actions.

**The gap:** Mid-market businesses—and lean startups that cannot afford a large customer service team for routine account inquiries—want *"chat with your own account"* for their customers, but do not have an AI infrastructure team to build secure, accurate, per-user agents.

---

## 3. The Solution
Oqadal is delivered as a chat widget, mobile SDK, SMS/WhatsApp channel and API. The business connects its systems once; from then on every logged-in customer can ask questions about their own account.

### 3.1 What the End User Can Do
* **Ask about facts:** *"What is my current balance?"*, *"When does my plan renew?"*, *"What is my policy number?"*
* **Ask for totals and trends:** *"How much did I spend on food delivery in 2026?"*, *"Compare my energy use this winter to last winter."*
* **Ask about status:** *"Where is my order?"*, *"What is happening with my claim?"*, *"Has my refund been processed?"*
* **Ask about their documents:** *"Does my plan cover physiotherapy?"*, *"What does my contract say about early cancellation?"* (answered by quoting the document with a citation)
* **Take approved actions:** *"Change my payment date to the 15th"*, *"Cancel my order"*, *"Download my tax slip"*, always with an explicit confirmation step.
* **Reach a human:** At any point, with the conversation and relevant account context handed over so the customer never repeats themselves.

### 3.2 What the Business Gets
* A branded agent that looks and feels like part of their own product
* A no-code admin console to connect systems, set rules, review conversations and see savings
* Strict control over what the agent may read, say and do
* A full audit trail of every question, data access and action
* Analytics showing what customers ask, what was resolved and where the gaps are

### 3.3 Example Questions by Industry

| Industry | Typical Customer Questions | Typical Systems |
| :--- | :--- | :--- |
| **Banking / fintech / credit unions** | Spending by merchant or category; balance; pending transactions; statement dates; card status | Core banking, Plaid/Flinks, card processor |
| **E-commerce / retail** | Order status; returns and refunds; order history totals; loyalty points | Shopify, WooCommerce, Stripe, shipping APIs |
| **Subscriptions / SaaS** | Plan details; next invoice; usage this month; seat count; billing history | Stripe, Chargebee, product database |
| **Insurance** | Deductible; coverage wording; payment schedule; claim status; documents | Guidewire, Applied Epic, policy admin systems |
| **Utilities / telecom** | Current bill; usage comparison; payment arrangements; outages on my account | Billing system, CRM, metering data |
| **Fitness / bookings / clinics** | Classes or sessions left; next appointment; membership expiry; receipts | Mindbody, Jane, booking platforms |
| **Property management** | Rent balance; maintenance request status; lease end date | Yardi, Buildium, AppFolio |
| **Education** | Fees owing; grades posted; enrolment status | Student information systems |

---

## 4. How It Works for the End User

### 4.1 Typical Conversation Flow
1. The customer logs in to the business's website or app as they normally do.
2. They open the chat (or text the business's number). The agent already knows who they are from their login session; no extra sign-in is needed.
3. They ask a question in plain language, in English, French or another supported language.
4. The agent works out what data is needed, fetches only that customer's records, and computes any numbers with code.
5. The agent answers in plain language, with the figures, a short explanation and a link or citation to the source (a transaction list, the policy page, the invoice).
6. If the customer wants to act (*"change my payment date"*), the agent shows exactly what will change and asks them to confirm.
7. If the question is outside the agent's allowed scope, or the customer is unhappy, the agent hands over to a human with the full context.

### 4.2 Example Exchange

```text
Customer: How much did I spend on Uber this year?

Oqadal:   You spent $1,284.60 on Uber in 2026 across 63 transactions
          (Jan 1 to Dec 6). That includes $912.40 on Uber rides and
          $372.20 on Uber Eats. Your highest month was March ($214.75).
          [View the 63 transactions]

Customer: Can you set a monthly alert if it goes over $100?

Oqadal:   I can set this up:
          - Alert: Uber spending over $100 in a calendar month
          - Sent to: push notification and email
          Confirm?  [Yes, set it up]  [Cancel]
```

### 4.3 Experience Principles
* **Answer first:** Lead with the number or status, then the detail.
* **Show the working:** Link to the underlying records so the customer can verify.
* **Never guess:** If data is missing or ambiguous, say so and ask a clarifying question.
* **Confirm before changing anything:** Every action shows a clear summary and needs an explicit yes.
* **Easy exit to a human:** Always one tap away.

---

## 5. Product Architecture
Oqadal is split into a **shared core engine**, which is identical for every customer, and a **connector layer**, which differs by the systems each business uses. This split is what makes the product plug-and-play across industries.

### 5.1 Components

| Component | Responsibility |
| :--- | :--- |
| **Channels** | Web chat widget, React / iOS / Android SDKs, SMS and WhatsApp, voice (later), REST API for custom front ends |
| **Identity gateway** | Verifies the business's signed user token; establishes `tenant_id` and `user_id` for the session; nothing downstream can change them |
| **Orchestrator (agent runtime)** | Understands the question, plans the steps, chooses tools, composes the answer; uses a large language model behind a model-agnostic interface |
| **Tool layer** | Three tool types: structured queries (SQL), document retrieval (RAG), and API calls (read and action) |
| **Connector layer** | Pre-built and custom connectors that turn a business's systems into safe, user-scoped tools |
| **Policy and guardrail engine** | Per-tenant rules on topics, wording, data fields, actions and escalation; blocks or rewrites unsafe responses |
| **Computation sandbox** | Runs all arithmetic, aggregation and date logic in code, never in the language model |
| **Audit and observability** | Immutable log of every message, tool call, data access, action and model version; tracing and evaluation |
| **Admin console** | Connect systems, map fields, set rules, brand the widget, review conversations, view analytics |
| **Handoff service** | Passes conversation and context to the business's helpdesk (Zendesk, Intercom, Freshdesk, Salesforce Service Cloud) or live chat |

### 5.2 Request Lifecycle
1. Business app embeds the widget and passes a short-lived signed token (JWT) identifying the user.
2. Identity gateway validates the signature against the business's registered key, checks expiry and audience, and fixes `tenant_id` + `user_id` for the session.
3. Orchestrator receives the question and the list of tools that this tenant has enabled.
4. Orchestrator plans: for example, *"query transactions where merchant matches Uber and date in 2026, then sum"*.
5. Tool layer executes. The `user_id` filter is injected by the platform, not written by the AI, so the model cannot request another user's data.
6. Computation sandbox calculates totals and comparisons from the returned rows.
7. Orchestrator drafts an answer with citations; guardrail engine checks it against tenant rules.
8. Answer is returned to the channel; everything is written to the audit log.

### 5.3 Identity and Tenant Isolation
Isolation is the most important property of the product. It is enforced in layers so that no single mistake leaks data.

* **Signed identity, not AI-chosen identity:** The user is identified only by a cryptographically signed token from the business. The language model never receives or chooses a user ID.
* **Platform-injected scoping:** Every database query, search and API call has `tenant_id` and `user_id` applied by the tool layer, outside the model's control.
* **Database row-level security:** For database connections, Postgres row-level security (or equivalent) is set per session as a second barrier.
* **Separate storage per tenant:** Each business gets its own encryption keys and logical partition (namespace) for documents and embeddings; enterprise customers can get dedicated infrastructure.
* **Delegated API access:** Where possible, API calls use the end user's own OAuth token or a token scoped to that user, so the business's own permission system is enforced too.
* **Continuous tests:** Automated *"cross-tenant probes"* try to access other users' data on every release and in production canaries.

### 5.4 The Three Ways the Agent Answers
1. **A. Structured queries (for numbers and lists):** Used for transactions, orders, invoices, usage and any data in tables. The orchestrator produces a query plan against a semantic layer (a business-friendly description of tables, fields and metrics). The platform turns the plan into SQL, injects the user filter, and runs it read-only with row and time limits. Results go to the computation sandbox. *Why:* language models are unreliable at arithmetic and counting. SQL and code are exact.
2. **B. Document retrieval (for wording and explanations):** Used for policy documents, contracts, terms, statements and help articles. Documents are split into passages, embedded and stored per tenant (and per user for personal documents). Answers quote the relevant passage and link to it.
3. **C. API tools (for live status and actions):** Used for order tracking, claim status, payment changes and anything that must be real-time or must change something. Each API endpoint is wrapped as a tool with a schema, a risk level and rules on whether confirmation or human approval is needed.

### 5.5 Actions and Confirmation

| Risk Level | Examples | Rule |
| :--- | :--- | :--- |
| **Read** | Balance, order status, download a document | Allowed automatically within scope |
| **Low-risk write** | Update communication preferences, set an alert | Customer confirms in the chat |
| **Medium-risk write** | Change payment date, cancel an order, update address | Customer confirms; optional step-up verification (one-time code) |
| **High-risk write** | Refunds over a limit, account closure, payee changes | Creates a request for human approval; never executed by the agent alone |

### 5.6 Guardrails
* **No AI arithmetic:** Any number in an answer must come from a tool result or the computation sandbox.
* **Grounding check:** Every factual claim is checked against retrieved data; unsupported claims are removed or the agent says it does not know.
* **Industry rule packs:** For example, insurance (*"quote policy wording; do not decide whether a claim is covered"*), banking (*"no investment advice"*), health (*"no medical advice"*).
* **Prompt-injection defence:** Content from documents, emails or API responses is treated as data, never as instructions; tools available to the model are limited to the tenant's allow-list.
* **Sensitive data masking:** Card numbers, government ID numbers and similar fields are masked or never loaded into the model.
* **Tone and brand rules:** Per-tenant style, banned phrases, required disclaimers.
* **Escalation triggers:** Complaints, distress, legal threats, fraud indicators and repeated failures route to a human.

---

## 6. Integration: How a Business Plugs In
The core engine never changes per customer. What changes is how the business's data is reached. There are three integration modes, and a business can mix them.

| Mode | How It Works | Best For | Effort |
| :--- | :--- | :--- | :--- |
| **1. Pre-built connector** | Choose a supported system (e.g. Stripe, Shopify), authorise access, map the user ID | Businesses on common SaaS platforms | Minutes to hours |
| **2. API description** | Upload an OpenAPI spec or point to an MCP server; the platform turns endpoints into tools; the business marks each as read or action and sets risk levels | Businesses with their own APIs | Hours to days |
| **3. Database / warehouse** | Provide a read-only replica or warehouse view (Postgres, MySQL, SQL Server, Snowflake, BigQuery); define the user key and semantic layer | Businesses with data in their own databases | Days |

### 6.1 Onboarding Steps
1. Create a workspace and choose the industry template (pre-fills rules, example questions and suggested connectors).
2. Connect data sources using one or more of the three modes.
3. **Map identity:** Tell the platform which field in each source is the customer ID and how it matches the user ID in the login token.
4. **Review the auto-generated semantic layer:** Rename fields into plain language, define metrics such as *"spend"* or *"usage"*.
5. **Set rules:** Allowed topics, forbidden topics, required disclaimers, actions enabled and their risk levels, escalation path.
6. **Brand the widget:** Colours, logo, name, greeting, languages.
7. Test in the sandbox with test users; run the built-in evaluation suite of example questions.
8. Embed the widget or SDK and go live to a small percentage of users, then expand.

### 6.2 Embedding the Widget

```html
<script src="https://cdn.oqadal.com/widget.js"></script>
<script>
  Oqadal.init({
    workspace: "acme-shop",
    // short-lived token signed by the business's backend
    userToken: await fetch("/api/agent-token").then(r => r.text()),
    theme: { primary: "#14532D", name: "Acme Assistant" },
    locale: "en-CA"
  });
</script>
```

### 6.3 Issuing the User Token (Business Backend)

```javascript
// Node.js example: called only for logged-in users
app.get("/api/agent-token", requireLogin, (req, res) => {
  const token = jwt.sign(
    { sub: req.user.customerId, tenant: "acme-shop", scope: "read actions:low" },
    PRIVATE_KEY,
    { algorithm: "RS256", expiresIn: "15m", audience: "oqadal" }
  );
  res.send(token);
});
```

### 6.4 Connector Roadmap

| Category | Launch Connectors | Later |
| :--- | :--- | :--- |
| **Payments and billing** | Stripe | Chargebee, Recurly, Moneris, Square |
| **E-commerce** | Shopify | WooCommerce, BigCommerce, ShipStation, Canada Post / UPS tracking |
| **Databases** | Postgres, MySQL | SQL Server, Snowflake, BigQuery |
| **Generic** | OpenAPI import, MCP servers | GraphQL |
| **CRM / helpdesk** | Zendesk (handoff) | Salesforce, HubSpot, Intercom, Freshdesk |
| **Financial data** | — | Plaid, Flinks (Canada), core banking via partners |
| **Insurance** | — | Guidewire (PolicyCenter, BillingCenter, ClaimCenter), Applied Epic |
| **Bookings / health** | — | Mindbody, Jane App, Calendly |
| **Property** | — | Yardi, Buildium, AppFolio |

---

## 7. Admin Console for Businesses
* **Connections:** Add, test and monitor data sources; see sync status and errors.
* **Semantic layer editor:** Name tables, fields and metrics in business language; mark sensitive fields.
* **Rules and policies:** Topic allow/deny lists, disclaimers, tone, action permissions, escalation rules.
* **Conversation review:** Search transcripts, see which tools were called and what data was accessed, flag answers for correction.
* **Evaluation suite:** A bank of test questions with expected answers, re-run automatically after every configuration change.
* **Analytics:** Top questions, resolution rate, handoff rate, satisfaction, estimated cost saved, unanswered-question themes.
* **Roles and access:** Owner, admin, analyst and reviewer roles; single sign-on for staff.
* **Billing and usage:** Active users, conversations, plan limits.

---

## 8. Security, Privacy and Compliance
Businesses will only connect customer data if they trust the platform. Security is part of the product, not an add-on.

### 8.1 Security Controls
* Encryption in transit (TLS 1.2+) and at rest (AES-256), with separate keys per tenant; customer-managed keys for enterprise
* Least-privilege connectors: read-only by default; write access only for actions the business enables
* Short-lived tokens; no long-term storage of end-user credentials
* Data minimisation: only the fields needed for an answer are loaded into the model context
* Configurable retention for transcripts and logs; deletion on request
* Model providers used under zero-data-retention / no-training terms
* Regular third-party penetration testing and a public vulnerability disclosure process

### 8.2 Privacy and Regulation (Canada First)
* **PIPEDA and provincial laws:** The business is the data controller; the platform acts as a service provider under a data processing agreement. Quebec's Law 25 requires extra care (privacy impact assessments, cross-border transfer rules).
* **Data residency:** Canadian hosting region available from launch; US and EU regions later.
* **Sector rules:** Financial institutions (OSFI guidance on third-party risk), insurers (provincial regulators and licensing rules on advice), health (provincial health privacy laws) bring extra requirements; these are handled through industry rule packs and enterprise contracts.
* **Payment data:** The platform is designed to stay outside PCI scope by never storing or displaying full card numbers.
* **Certifications roadmap:** SOC 2 Type I in year one, Type II in year two; ISO 27001 when enterprise demand requires it.

> **Important:** This document is not legal advice. Before launch, get a privacy lawyer to review contracts, the data processing agreement and the approach for each regulated industry.

---

## 9. Competitive Landscape

| Category | Examples | Strength | Where Oqadal Differs |
| :--- | :--- | :--- | :--- |
| **Enterprise banking assistants** | Kasisto (Backbase), Personetics, Bank of America Erica (in-house) | Deep banking features, proven at large banks | Multi-industry, mid-market pricing, fast setup |
| **Embedded analytics with AI chat** | Knowi, WisdomAI, BlazeSQL, Sigma, Bold BI, Reveal | Strong on data warehouses and dashboards | Support-first: live APIs, documents, actions, handoff; measured by contacts deflected, not dashboards |
| **Support AI agents** | Intercom Fin, Ada, Sierra, Decagon | Strong on help-centre content and support workflows | Per-user data access and exact math are the core, not an add-on; works with any helpdesk |
| **Platform vendors' own AI** | e.g. Guidewire ProNavigator (staff-facing, launched 2026) | Native to their platform | Customer-facing, and works across all the systems a business uses |
| **Build it in-house** | LangGraph, LlamaIndex, cloud AI services | Full control | Months of engineering and ongoing security risk avoided |

### 9.1 Positioning Statement
For support and product leaders at growing businesses who are flooded with routine account questions, **Oqadal** is an embeddable AI agent that answers each customer's questions about their own account, accurately and securely. Unlike FAQ bots and analytics chat tools, it connects to live systems, does exact math, takes approved actions and keeps every user's data isolated.

---

## 10. Business Model and Pricing

### 10.1 Pricing Tiers (Draft)

| Plan | Price (CAD, Draft) | Includes |
| :--- | :--- | :--- |
| **Developer** | Free | Sandbox, 100 test users, 1 connector, platform branding |
| **Starter** | $399 / month | Up to 2,000 monthly active end users, 3 connectors, white-label widget, email support |
| **Growth** | $1,499 / month | Up to 20,000 monthly active end users, unlimited connectors, actions, helpdesk handoff, analytics |
| **Enterprise** | Custom (from ~$4,000 / month) | Dedicated infrastructure, Canadian residency guarantee, SSO, custom connectors, SLA, security reviews |
| **Usage fee (all paid plans)** | $0.25 – $0.75 per resolved conversation | Charged only when the conversation ends without a human handoff |
| **Setup / custom connectors** | $5,000 – $30,000 one-time | Delivered with the Nodeline agency team for complex or legacy systems |

*Pricing logic:* A routine support contact typically costs a business several dollars to handle by phone or email. Charging well below that for a resolved conversation keeps the return on investment obvious.

### 10.2 Unit Economics to Track
* Model and infrastructure cost per conversation (target: under 20% of the per-conversation price)
* Gross margin (target: 70%+ at scale)
* Customer acquisition cost and payback period (target: under 12 months)
* Net revenue retention (target: over 110% as customers expand to more users and connectors)

---

## 11. Go-to-Market Strategy
Build a horizontal platform, but sell into one industry at a time. Each industry reuses the same connectors, so each new customer in that industry is cheaper to onboard than the last.

| Phase | Target Segment | Why This Order |
| :--- | :--- | :--- |
| **1. Beachhead** | Shopify and Stripe-based businesses: e-commerce, subscriptions, SaaS | Standard APIs, short sales cycles, self-serve possible, high volume of *"where is my order / what am I paying"* questions |
| **2. Expand** | Bookings, fitness studios, clinics, property managers | Common platforms (Mindbody, Jane, Buildium); similar question patterns |
| **3. Regulated** | Credit unions, regional insurers, utilities | Higher contract values; needs SOC 2, Canadian residency and industry rule packs first |

### 11.1 Channels
* **Founder-led sales:** Direct outreach to support leads and founders; live demo on their own type of data.
* **App marketplaces:** Shopify App Store, Stripe App Marketplace, Zendesk Marketplace.
* **Agency partners:** Nodeline and other development agencies resell and implement.
* **Content:** Calculators (*"how many tickets could you deflect?"*), case studies, technical posts on secure multi-tenant AI.
* **Platform partnerships:** Technology partner programs (for example Guidewire Marketplace) once the regulated phase begins.

### 11.2 Ideal First Customer
* 5,000 to 200,000 customers with logins
* A support team of 3 to 50 people (or lean startups without dedicated account-support staff)
* Data in Stripe, Shopify or a Postgres database
* A visible pain: long queues, after-hours tickets, repetitive *"where is / how much"* questions

---

## 12. Success Metrics

| Metric | Definition | Early Target |
| :--- | :--- | :--- |
| **Resolution (deflection) rate** | Conversations ended without human handoff and without the customer contacting support again within 48 hours | 40–60% |
| **Answer accuracy** | Share of sampled answers judged correct against source data | 98%+ on numeric answers |
| **Data isolation incidents** | Any exposure of one user's data to another | Zero, always |
| **Customer satisfaction** | Thumbs up / CSAT after conversation | 4.3 / 5+ |
| **Time to first answer** | From question to first response | Under 4 seconds for reads |
| **Time to go live** | Signup to production for a pre-built connector | Under 1 week |
| **Support cost saved** | Resolved conversations x the business's cost per contact | Shown live in the admin console |

---

## 13. MVP Scope and Roadmap

### 13.1 MVP (First 60 Days)
* **Goal:** A working demo and 3 paying pilots in the beachhead segment.
* **In scope:** Web widget; JWT identity; Stripe, Shopify and Postgres connectors; OpenAPI import (read-only); structured queries plus computation sandbox; document retrieval; low-risk actions with confirmation; basic admin console (connections, rules, transcripts); audit log; Canadian hosting.
* **Out of scope for MVP:** Mobile SDKs, SMS/WhatsApp, voice, high-risk actions, SSO, multiple languages beyond English and French, regulated industry packs.

### 13.2 Suggested Technology Stack

| Layer | Choice | Reason |
| :--- | :--- | :--- |
| **Backend** | Node.js / TypeScript (or Python/FastAPI for the agent runtime) | Fits existing skills; strong ecosystem for AI tooling |
| **Agent runtime** | Custom orchestrator with tool calling; model-agnostic (Anthropic, OpenAI, others) | Avoid lock-in; swap models per cost and quality |
| **Database** | PostgreSQL with row-level security; `pgvector` for embeddings at first | One system for metadata, isolation and vectors early on |
| **Queue / jobs** | Redis + BullMQ or a managed queue | Connector syncs and document ingestion |
| **Computation sandbox** | Isolated container running SQL and Python with time and memory limits | Exact math, safe execution |
| **Front end** | React / Next.js for console; lightweight web component for the widget | Fast to build; embeddable anywhere |
| **Infrastructure** | Docker / Kubernetes on AWS or Azure Canada Central regions | Canadian data residency |
| **Observability** | OpenTelemetry tracing, structured logs, evaluation harness | Debugging, audit and quality tracking |

### 13.3 Roadmap

| Timeframe | Milestones |
| :--- | :--- |
| **Months 0–2** | MVP, demo store, 20 pitches, 3 paid pilots |
| **Months 3–6** | Self-serve onboarding; Shopify and Stripe marketplace listings; Zendesk and Intercom handoff; medium-risk actions with step-up verification; 10–15 customers |
| **Months 6–12** | Mobile SDKs, SMS/WhatsApp; bookings and property connectors; SOC 2 Type I; French-language quality; 30–50 customers |
| **Year 2** | Regulated packs (credit unions, insurance including Guidewire); dedicated infrastructure; voice channel; SOC 2 Type II; US expansion |

---

## 14. Risks and Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Data leak between users** | Severe; could end the business | Layered isolation (signed identity, platform-injected filters, row-level security, per-tenant keys), automated cross-tenant tests, external pen tests |
| **Wrong answers (especially numbers)** | Loss of trust; customer harm | All math in code; grounding checks; citations; evaluation suites per customer; *"I don't know"* over guessing |
| **Agent gives regulated advice** | Legal and regulatory exposure | Industry rule packs; quote documents rather than interpret; mandatory handoff for advice topics |
| **"Plug-and-play" turns into custom projects** | Slow growth, low margins | Vertical-first selling; reusable connectors; charge for custom setup through the agency |
| **Big vendors add the feature** | Price pressure | Move fast; cross-system coverage; Canadian residency and compliance; focus on mid-market |
| **Model costs rise or quality changes** | Margin and accuracy | Model-agnostic runtime; smaller models for routing; caching; per-tenant cost monitoring |
| **Prompt injection via data** | Unsafe actions or leaks | Treat all retrieved content as data; tool allow-lists; confirmation for writes; high-risk actions need humans |
| **Long enterprise sales cycles** | Cash-flow strain | Start with fast-buying segments; fund growth with paid setup and agency work |
| **Solo founder capacity** | Slower delivery | Narrow MVP; hire or partner for security/compliance early; use the agency for implementation |

---

## 15. Validation Plan and Next Steps

### 15.1 Questions to Answer Before Building More
1. What percentage of support contacts are routine account lookups? *(Target: at least 30%)*
2. What does each contact cost the business today?
3. Who owns the budget: support, product or IT?
4. What would stop them from connecting customer data to a third party?
5. Would they pay for a pilot within 30 days?

### 15.2 Next 30 Days
1. **Customer discovery:** Interview 15 support or product leaders at Shopify/Stripe-based businesses (plus lean startups lacking dedicated account support) using the questions above.
2. **Build the interactive demo:** Create a realistic sandbox store with sample orders, subscriptions and payments capable of answering queries like *"What did I spend in October?"* and executing confirmed actions like *"Cancel my last order"*.
3. **Sales collateral:** Record a 2-minute demo video and produce a one-page executive brief highlighting per-user isolation, zero-hallucination math, and support deflection ROI.
4. **Pilot outreach:** Pitch 20 qualified prospects using the live demo to secure 3 paid design-partner pilots for the 60-day MVP build.
