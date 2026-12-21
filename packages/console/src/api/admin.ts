// Super-Admin Console API (spec §5.2). Restricted to internal Prairiestack SSO + MFA.
import { call } from './client';
import * as m from '../data/mock-admin';

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export const adminApi = {
  tenants: () => call<m.Tenant[]>('/superadmin/tenants', () => m.tenants),
  provision: (body: { name: string; slug: string; region: m.Region; plan: m.Tenant['plan']; limits: Record<string, number> }) =>
    call<m.Tenant>('/superadmin/tenants/provision', () => ({
      id: `tn_${body.slug.slice(0, 5)}_${Math.random().toString(16).slice(2, 6)}`, slug: body.slug, name: body.name, plan: body.plan, region: body.region,
      mau30: 0, resolution: 0, llmSpend30: 0, health: 'healthy', created: '2026-12-19', cmek: false,
    }), post(body)),
  canary: () => call<{ probes: m.ProbeRow[]; keys: m.KeyAudit[]; access: m.AccessEntry[] }>(
    '/superadmin/security/canary-status', () => ({ probes: m.probes, keys: m.keyAudit, access: m.accessLog })),
  unitEconomics: () => call('/superadmin/telemetry/unit-economics', () => ({ ...m.unitEconomics(), routes: m.routes, overrides: m.overrides, providers: m.providers })),
  catalog: () => call<m.Template[]>('/superadmin/catalog', () => m.templates),
};
