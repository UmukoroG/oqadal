// Tenant Workspace Console API (spec §5.2). Every route is scoped server-side by the
// workspace session (tenant_id) and Postgres RLS; the slug in the path is for routing only.
import { call } from './client';
import * as m from '../data/mock-tenant';
import type {
  ActionTool, AnalyticsSummary, Billing, Connection, Conversation, Doc, EvalCase, Metric,
  Policies, SemanticTable, SigningKey, TeamMember, WidgetConfig, Workspace,
} from '../data/tenant-types';

const ws = (slug: string) => `/workspaces/${slug}`;
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
const put = (body: unknown): RequestInit => ({ method: 'PUT', body: JSON.stringify(body) });

export const tenantApi = {
  workspaces: () => call<Workspace[]>('/workspaces', () => m.workspaces),

  analytics: (slug: string, days: number) =>
    call<AnalyticsSummary>(`${ws(slug)}/analytics/summary?days=${days}`, () => m.analytics(days)),

  connections: (slug: string) => call<Connection[]>(`${ws(slug)}/connections`, () => m.connections),
  createConnection: (slug: string, body: Partial<Connection> & { secret?: string }) =>
    call<Connection>(`${ws(slug)}/connections`, () => ({ ...m.connections[0], ...body, id: `con_${Date.now()}` } as Connection), post(body)),
  testIdentity: (slug: string, connectionId: string, userId: string) =>
    call<{ ok: boolean; rows: Record<string, string>[] }>(
      `${ws(slug)}/connections/${connectionId}/test-identity`,
      () => userId.trim()
        ? { ok: true, rows: [{ app_user_id: userId.trim(), email: 'j•••@example.com', orders: '23', created: '2023-04-11' }] }
        : { ok: false, rows: [] },
      post({ userId }),
    ),

  semanticLayer: (slug: string) =>
    call<{ tables: SemanticTable[]; metrics: Metric[]; documents: Doc[]; actions: ActionTool[] }>(
      `${ws(slug)}/semantic-layer`,
      () => ({ tables: m.tables, metrics: m.metrics, documents: m.documents, actions: m.actions }),
    ),
  saveSemanticLayer: (slug: string, body: unknown) => call(`${ws(slug)}/semantic-layer`, () => ({ ok: true }), put(body)),

  policies: (slug: string) => call<Policies>(`${ws(slug)}/policies`, () => m.policies),
  savePolicies: (slug: string, body: Policies) => call(`${ws(slug)}/policies`, () => ({ ok: true }), put(body)),

  widget: (slug: string) =>
    call<{ config: WidgetConfig; keys: SigningKey[] }>(`${ws(slug)}/deploy`, () => ({ config: m.widget, keys: m.signingKeys })),

  conversations: (slug: string) => call<Conversation[]>(`${ws(slug)}/conversations`, () => m.conversations),
  trace: (slug: string, id: string) =>
    call<Conversation | undefined>(`${ws(slug)}/conversations/${id}/trace`, () => m.conversations.find((c) => c.id === id)),

  evaluations: (slug: string) => call<EvalCase[]>(`${ws(slug)}/evaluations`, () => m.evalCases),
  runEvaluations: (slug: string) =>
    call<{ passed: number; failed: number }>(`${ws(slug)}/evaluations/run`, () => ({
      passed: m.evalCases.filter((c) => c.lastResult !== 'fail').length,
      failed: m.evalCases.filter((c) => c.lastResult === 'fail').length,
    }), post({})),

  publish: (slug: string, changes: string[]) =>
    call<{ version: number }>(`${ws(slug)}/publish`, () => ({ version: 8 }), post({ changes })),

  team: (slug: string) => call<TeamMember[]>(`${ws(slug)}/team`, () => m.team),
  billing: (slug: string) => call<Billing>(`${ws(slug)}/billing`, () => m.billing),
};
