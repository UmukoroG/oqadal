import { useMemo, useState } from 'react';
import useSWR, { mutate } from 'swr';
import { adminApi } from '../../api/admin';
import { Badge, Callout, Card, DemoBanner, Field, Kpi, Modal, PageHead, SearchInput, Segmented, Stepper, fmtMoney, fmtNum } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import type { Region, Tenant } from '../../data/mock-admin';

const healthTone = { healthy: 'safe', degraded: 'warn', incident: 'danger' } as const;

function ProvisionModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [region, setRegion] = useState<Region>('ca-central-1');
  const [plan, setPlan] = useState<Tenant['plan']>('Starter');
  const [limits, setLimits] = useState({ tokensPerMin: 60000, sandboxCpu: 1, sandboxMemMb: 512, dbConnections: 10 });
  const [done, setDone] = useState<Tenant | null>(null);
  const slugOk = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);

  const submit = async () => {
    const t = await adminApi.provision({ name, slug, region, plan, limits });
    mutate('admin-tenants', (cur: Tenant[] = []) => [...cur, t], { revalidate: false });
    setDone(t);
  };

  return (
    <Modal wide title={done ? 'Tenant provisioned' : 'Provision tenant'} description={done ? undefined : 'Creates an isolated workspace. The tenant ID and region can’t be changed later.'} onClose={onClose}
      footer={done ? <button className="btn btn--primary" style={{ marginLeft: 'auto' }} onClick={onClose}>Done</button> : <>
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
        <span className="spacer" /><button className="btn" onClick={onClose}>Cancel</button>
        {step === 0 && <button className="btn btn--primary" disabled={!name || !slugOk} onClick={() => setStep(1)}>Continue</button>}
        {step === 1 && <button className="btn btn--primary" onClick={() => setStep(2)}>Review</button>}
        {step === 2 && <button className="btn btn--primary" onClick={submit}><Icon name="lock" size={13} /> Provision</button>}
      </>}>
      {done ? (
        <div className="stack">
          <Callout tone="safe"><b>{done.name}</b> is ready. Send the owner invite from the tenant’s workspace settings.</Callout>
          <dl className="kv" style={{ fontSize: 13 }}>
            <dt>tenant_id</dt><dd>{done.id}</dd><dt>slug</dt><dd>{done.slug}</dd><dt>region</dt><dd>{done.region}</dd>
            <dt>RLS schema</dt><dd>tenant_{done.id.split('_')[1]}</dd><dt>KMS key</dt><dd>alias/oqadal/{done.slug}</dd><dt>vector namespace</dt><dd>ns_{done.id}</dd>
          </dl>
        </div>
      ) : (
        <>
          <Stepper steps={['Organisation', 'Hard limits', 'Review']} current={step} />
          {step === 0 && (
            <div className="stack">
              <div className="grid grid-2">
                <Field label="Organisation name" htmlFor="pn"><input id="pn" className="input" value={name} onChange={(e) => { setName(e.target.value); if (!slug || slug === toSlug(name)) setSlug(toSlug(e.target.value)); }} /></Field>
                <Field label="Workspace slug" htmlFor="ps" hint={slug && !slugOk ? 'Lowercase letters, numbers and hyphens only' : `app.oqadal.com/w/${slug || '…'}`}>
                  <input id="ps" className="input input--mono" value={slug} onChange={(e) => setSlug(e.target.value)} />
                </Field>
              </div>
              <Field label="Hosting region" hint="Fixed for the tenant's lifetime. Canadian tenants subject to Law 25 must stay in ca-central-1.">
                <Segmented label="Region" value={region} onChange={setRegion} options={[{ value: 'ca-central-1', label: 'ca-central-1 (Montréal)' }, { value: 'us-east-1', label: 'us-east-1 (Virginia)' }]} />
              </Field>
              <Field label="Plan">
                <Segmented label="Plan" value={plan} onChange={setPlan} options={(['Developer', 'Starter', 'Growth', 'Enterprise'] as const).map((p) => ({ value: p, label: p }))} />
              </Field>
            </div>
          )}
          {step === 1 && (
            <div className="grid grid-2">
              {([
                ['tokensPerMin', 'Max LLM tokens / minute', 1000],
                ['sandboxCpu', 'Sandbox CPU (vCPU)', 0.5],
                ['sandboxMemMb', 'Sandbox memory (MB)', 128],
                ['dbConnections', 'Concurrent DB connections', 1],
              ] as const).map(([k, label, step]) => (
                <Field key={k} label={label} htmlFor={k}>
                  <input id={k} type="number" className="input input--mono" step={step} min={step} value={limits[k]} onChange={(e) => setLimits({ ...limits, [k]: Number(e.target.value) })} />
                </Field>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="stack">
              <ul className="change-list">
                <li><Icon name="key" size={14} /> Immutable <code className="code-inline">tenant_id</code> and slug <b className="mono">{slug}</b></li>
                <li><Icon name="database" size={14} /> Isolated Postgres RLS schema in <b>{region}</b></li>
                <li><Icon name="lock" size={14} /> Dedicated KMS encryption key</li>
                <li><Icon name="layers" size={14} /> Separate vector namespace</li>
                <li><Icon name="zap" size={14} /> Limits: {fmtNum(limits.tokensPerMin)} tokens/min · {limits.sandboxCpu} vCPU / {limits.sandboxMemMb} MB sandbox · {limits.dbConnections} DB connections</li>
              </ul>
              <Callout tone="warn">The region can’t be changed after provisioning. Moving a tenant means re-provisioning and migrating.</Callout>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
const toSlug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function ImpersonateModal({ t, onClose }: { t: Tenant; onClose: () => void }) {
  const [ticket, setTicket] = useState('');
  const [reason, setReason] = useState('');
  const ok = /^[A-Z]+-\d+$/.test(ticket.trim()) && reason.trim().length >= 15;
  return (
    <Modal title={`View ${t.name} as support`} description="Read-only. Opens the tenant console with editing, publishing and secrets disabled." onClose={onClose}
      footer={<><span className="spacer" /><button className="btn" onClick={onClose}>Cancel</button>
        <a className={`btn btn--primary ${ok ? '' : 'disabled'}`} aria-disabled={!ok} href={ok ? `/w/${t.slug}/overview` : undefined} target="_blank" rel="noreferrer" onClick={(e) => { if (!ok) e.preventDefault(); }}>
          <Icon name="eye" size={13} /> Open read-only
        </a></>}>
      <div className="stack">
        <Field label="Support ticket" htmlFor="tk" hint="e.g. SUP-1184"><input id="tk" className="input input--mono" value={ticket} onChange={(e) => setTicket(e.target.value.toUpperCase())} /></Field>
        <Field label="Reason" htmlFor="rs" hint="At least 15 characters. Shown to the tenant’s Owner in their audit log."><textarea id="rs" className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Callout tone="info" icon="lock">This session, and every screen you open, is written to the staff access ledger.</Callout>
      </div>
    </Modal>
  );
}

export function Tenants() {
  const { data = [] } = useSWR('admin-tenants', adminApi.tenants);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState<'all' | Region>('all');
  const [provision, setProvision] = useState(false);
  const [imp, setImp] = useState<Tenant | null>(null);

  const list = useMemo(() => data.filter((t) => (region === 'all' || t.region === region) &&
    (!q || `${t.name} ${t.slug} ${t.id}`.toLowerCase().includes(q.toLowerCase()))), [data, q, region]);
  const totalMau = data.reduce((s, t) => s + t.mau30, 0);
  const spend = data.reduce((s, t) => s + t.llmSpend30, 0);

  return (
    <>
      <PageHead title="Tenant directory" description="Every organisation on the platform, its region and health."
        actions={<button className="btn btn--primary" onClick={() => setProvision(true)}><Icon name="plus" size={14} /> Provision tenant</button>} />
      <DemoBanner />
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <Kpi label="Tenants" value={data.length} foot={<span>{data.filter((t) => t.region === 'ca-central-1').length} in ca-central-1</span>} />
        <Kpi label="Active end users (30d)" value={fmtNum(totalMau)} />
        <Kpi label="LLM spend (30d)" value={fmtMoney(spend)} />
        <Kpi label="Health" value={`${data.filter((t) => t.health === 'healthy').length}/${data.length}`} foot={<span>healthy</span>} />
      </div>
      <Card flush>
        <div className="row" style={{ padding: 12, borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ width: 300 }}><SearchInput value={q} onChange={setQ} placeholder="Search name, slug or tenant_id" /></div>
          <Segmented label="Region" value={region} onChange={setRegion} options={[{ value: 'all', label: 'All regions' }, { value: 'ca-central-1', label: 'ca-central-1' }, { value: 'us-east-1', label: 'us-east-1' }]} />
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Organisation</th><th>Plan</th><th>Region</th><th className="num">Active users (30d)</th><th className="num">Resolution</th><th className="num">LLM spend (30d)</th><th>Health</th><th /></tr></thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id}>
                  <td><div style={{ fontWeight: 600 }}>{t.name}</div><div className="mono subtle" style={{ fontSize: 11.5 }}>{t.id} · {t.slug}</div></td>
                  <td><Badge tone={t.plan === 'Enterprise' ? 'brand' : 'outline'}>{t.plan}</Badge></td>
                  <td className="mono">{t.region}{t.cmek && <div><Badge tone="info">CMEK</Badge></div>}</td>
                  <td className="num">{fmtNum(t.mau30)}</td>
                  <td className="num">{t.resolution ? `${t.resolution.toFixed(1)}%` : '—'}</td>
                  <td className="num">{fmtMoney(t.llmSpend30)}</td>
                  <td><Badge tone={healthTone[t.health]}>{t.health}</Badge></td>
                  <td className="num"><button className="btn btn--sm" onClick={() => setImp(t)}><Icon name="eye" size={13} /> View read-only</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {provision && <ProvisionModal onClose={() => setProvision(false)} />}
      {imp && <ImpersonateModal t={imp} onClose={() => setImp(null)} />}
    </>
  );
}
