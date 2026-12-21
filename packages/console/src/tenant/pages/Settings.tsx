import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, DemoBanner, Meter, PageHead, Tabs, fmtMoney } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { useWorkspace } from '../workspace';

const matrix: [string, boolean, boolean, boolean][] = [
  ['View analytics & conversation traces', true, true, true],
  ['Flag answers & promote to evaluations', true, true, true],
  ['Edit connections, semantic layer, guardrails', true, true, false],
  ['Brand the widget', true, true, false],
  ['View raw secrets', true, false, false],
  ['Rotate signing keys', true, false, false],
  ['Publish to production / roll back', true, false, false],
  ['Billing & team management', true, false, false],
];
const plans = [
  { name: 'Developer', price: 'Free', limit: '100 test users' },
  { name: 'Starter', price: '$399 / mo', limit: '2,000 MAUs' },
  { name: 'Growth', price: '$1,499 / mo', limit: '20,000 MAUs' },
  { name: 'Enterprise', price: 'Custom', limit: 'Dedicated infra' },
];

export function Settings() {
  const { slug, can } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'billing' ? 'billing' : 'team';
  const { data: team = [] } = useSWR(['team', slug], () => tenantApi.team(slug));
  const { data: billing } = useSWR(['billing', slug], () => tenantApi.billing(slug));

  return (
    <>
      <PageHead title="Team & billing" description="Who can change what, and what this workspace costs." />
      <DemoBanner />
      <Tabs value={tab} onChange={(t) => setParams({ tab: t })} tabs={[{ value: 'team', label: 'Team & roles', icon: 'users' }, { value: 'billing', label: 'Billing & usage', icon: 'dollar' }]} />

      {tab === 'team' ? (
        <div className="stack">
          <Card title="Members" description="Staff sign in with single sign-on." flush
            actions={<button className="btn btn--primary btn--sm" disabled={!can('team')}><Icon name="plus" size={13} /> Invite</button>}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Role</th><th>SSO</th><th>Last active</th></tr></thead>
                <tbody>{team.map((m) => (
                  <tr key={m.id}>
                    <td><div style={{ fontWeight: 600 }}>{m.name}</div><div className="subtle" style={{ fontSize: 12 }}>{m.email}</div></td>
                    <td>
                      <select className="vis-select" defaultValue={m.role} disabled={!can('team') || m.role === 'Owner'} aria-label={`Role for ${m.name}`}>
                        <option>Owner</option><option>Admin</option><option>Analyst / Reviewer</option>
                      </select>
                    </td>
                    <td>{m.sso ? <Badge tone="safe" icon="check">SSO</Badge> : <Badge tone="warn">Password</Badge>}</td>
                    <td className="muted">{m.lastActive}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
          <Card title="Role permissions" flush>
            <div className="table-wrap">
              <table className="table perm-matrix">
                <thead><tr><th>Permission</th><th>Owner</th><th>Admin</th><th>Analyst / Reviewer</th></tr></thead>
                <tbody>{matrix.map(([p, ...r]) => (
                  <tr key={p}><td>{p}</td>{r.map((v, i) => <td key={i}>{v ? <Icon name="check" size={15} className="" title="Allowed" /> : <span className="subtle" aria-label="Not allowed">—</span>}</td>)}</tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : billing ? (
        <div className="stack">
          {!can('billing') && <Callout tone="info" icon="lock">Only Owners can change plans or view invoices.</Callout>}
          <Card title="Plan">
            <div className="plan-card">
              {plans.map((p) => (
                <div key={p.name} className={`plan-opt ${p.name === billing.plan ? 'current' : ''}`}>
                  <b>{p.name} {p.name === billing.plan && <Badge tone="brand">Current</Badge>}</b>
                  <span>{p.price} · {p.limit}</span>
                </div>
              ))}
            </div>
          </Card>
          <div className="grid grid-2">
            <Card title="This billing period" description={`Ends ${billing.periodEnd}`}>
              <Meter label="Monthly active end users" used={billing.mau} limit={billing.mauLimit} />
              <div style={{ marginTop: 18 }} className="row">
                <span className="muted" style={{ flex: 1 }}>Resolved conversations</span>
                <b style={{ fontVariantNumeric: 'tabular-nums' }}>{billing.resolved.toLocaleString()}</b>
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <span className="muted" style={{ flex: 1 }}>Usage fee ({fmtMoney(billing.usageFee, 2)} per resolution)</span>
                <b>{fmtMoney(billing.resolved * billing.usageFee, 2)}</b>
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <span className="muted" style={{ flex: 1 }}>Platform fee</span><b>{fmtMoney(1499, 2)}</b>
              </div>
            </Card>
            <Card title="Invoices" flush actions={<a className="btn btn--sm" href="#billing-portal" aria-disabled={!can('billing')}><Icon name="external" size={13} /> Stripe billing portal</a>}>
              <table className="table">
                <tbody>{billing.invoices.map((i) => (
                  <tr key={i.id}><td className="mono">{i.id}</td><td>{i.date}</td><td className="num">{fmtMoney(i.amount, 2)}</td><td><Badge tone={i.status === 'Paid' ? 'safe' : 'warn'}>{i.status}</Badge></td></tr>
                ))}</tbody>
              </table>
            </Card>
          </div>
        </div>
      ) : null}
    </>
  );
}
