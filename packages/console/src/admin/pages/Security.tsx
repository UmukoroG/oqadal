import useSWR from 'swr';
import { adminApi } from '../../api/admin';
import { Badge, Callout, Card, DemoBanner, Kpi, PageHead } from '../../ui/kit';
import { Icon } from '../../ui/icons';

export function Security() {
  const { data } = useSWR('admin-canary', adminApi.canary);
  if (!data) return <PageHead title="Security, isolation probes & compliance" />;
  const total = data.probes.length * 24;
  const fails = data.probes.flatMap((p) => p.hours).filter((h) => h === 'fail').length;
  const warns = data.probes.flatMap((p) => p.hours).filter((h) => h === 'warn').length;

  return (
    <>
      <PageHead title="Security, isolation probes & compliance"
        description="Hourly probes try to reach one tenant’s data from another. Any failure pages on-call and trips the circuit breaker." />
      <DemoBanner />
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <Kpi icon="radar" label="Probe runs (24h)" value={total} />
        <Kpi icon="shield" label="Isolation failures (24h)" value={<span style={{ color: fails ? 'var(--status-danger)' : 'var(--status-safe)' }}>{fails}</span>} foot={<Badge tone={fails ? 'danger' : 'safe'}>{fails ? 'Circuit breaker tripped' : 'All tenants isolated'}</Badge>} />
        <Kpi icon="alert" label="Inconclusive (24h)" value={warns} foot={<span>Probe timed out; re-run passed</span>} />
        <Kpi icon="clock" label="Days since last failure" value="47" foot={<span>Last: forged sub claim, staging only</span>} />
      </div>

      <Card title="Cross-tenant isolation canary" description="Last 24 hours, one cell per hourly run. Oldest on the left."
        actions={<><span className="legend" style={{ fontSize: 12 }}><span><i style={{ background: 'var(--status-safe)' }} />Pass</span><span><i style={{ background: 'var(--status-warn)' }} />Inconclusive</span><span><i style={{ background: 'var(--status-danger)' }} />Fail</span></span></>}>
        <div className="stack" style={{ gap: 14 }}>
          {data.probes.map((p) => (
            <div key={p.name} style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16, alignItems: 'center' }}>
              <div><div style={{ fontWeight: 600 }}>{p.name}</div><div className="subtle" style={{ fontSize: 12 }}>{p.description}</div></div>
              <div className="probe-grid" role="img" aria-label={`${p.name}: ${p.hours.filter((h) => h === 'pass').length} of 24 passed`}>
                {p.hours.map((h, i) => <span key={i} className={`probe-cell ${h !== 'pass' ? `probe-cell--${h}` : ''}`} title={`${24 - i}h ago: ${h}`} />)}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16 }}><Callout tone="info">Alerts go to PagerDuty (security on-call) and #sec-alerts in Slack. A failure locks the affected tenants’ query paths until an engineer clears it.</Callout></div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Card title="Data residency & key audit" description="PIPEDA and Quebec Law 25: storage location is verified daily." flush>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tenant</th><th>Region</th><th>Storage</th><th>Residency</th><th>Key</th><th>Last rotation</th></tr></thead>
              <tbody>{data.keys.map((k) => (
                <tr key={k.tenant}>
                  <td style={{ fontWeight: 600 }}>{k.tenant}</td><td className="mono">{k.region}</td><td className="muted">{k.storage}</td>
                  <td><Badge tone={k.residency === 'verified' ? 'safe' : 'danger'} icon={k.residency === 'verified' ? 'check' : 'alert'}>{k.residency}</Badge></td>
                  <td><Badge tone={k.keyType === 'CMEK' ? 'info' : 'outline'}>{k.keyType}</Badge></td><td>{k.lastRotation}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <Card title="Staff access ledger" description="Immutable. Every staff login, tenant inspection and support action." flush
          actions={<button className="btn btn--sm"><Icon name="upload" size={13} /> Export</button>}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>When</th><th>Staff</th><th>Tenant</th><th>Action</th><th>Reason</th><th>Ticket</th><th>Mode</th></tr></thead>
              <tbody>{data.access.map((a) => (
                <tr key={a.id}>
                  <td className="mono nowrap">{a.when}</td><td>{a.staff}</td><td>{a.tenant}</td><td>{a.action}</td>
                  <td className="muted">{a.reason}</td><td className="mono">{a.ticket}</td>
                  <td><Badge tone={a.mode === 'write' ? 'warn' : 'outline'}>{a.mode}</Badge></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
