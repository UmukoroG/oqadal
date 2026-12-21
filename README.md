# Oqadal

An AI account agent businesses embed in their website or app, so each logged in customer can ask about their own account and get exact answers.

## Packages

| Package | What it is |
| --- | --- |
| `packages/landing` | Marketing site (Vite, one folder per page) |
| `packages/console` | Tenant workspace console and super-admin console (React, Vite) |
| `packages/widget` | Embeddable chat widget |
| `packages/api` | API server (Node, Postgres) |
| `packages/agent` | Agent service (Python) |

## Run locally

```bash
npm install
npm run dev           # API, widget and console
npm run dev:landing   # marketing site on http://localhost:5180
```

The API needs Postgres. See `packages/api/.env.example`.
