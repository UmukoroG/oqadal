import { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { useNavigate, useParams } from 'react-router-dom';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, DemoBanner, Drawer, Field, Modal, PageHead, Stepper } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { useCrumb } from '../Shell';
import { useWorkspace } from '../workspace';
import type { Connection } from '../../data/tenant-types';

const kinds: Record<Connection['kind'], { label: string; color: string; letter: string; mode: string; blurb: string; idFields: string[] }> = {
  stripe: { label: 'Stripe', color: '#635BFF', letter: 'S', mode: 'Pre-built connector', blurb: 'Payments, invoices, subscriptions', idFields: ['customer.metadata.app_user_id', 'customer.id', 'customer.email'] },
  shopify: { label: 'Shopify', color: '#5E8E3E', letter: 'S', mode: 'Pre-built connector', blurb: 'Orders, returns, customers', idFields: ['customer.id', 'customer.email', 'customer.metafields.app_user_id'] },
  postgres: { label: 'Postgres', color: '#336791', letter: 'P', mode: 'Read-only database', blurb: 'Read replica or warehouse view', idFields: ['orders.customer_id', 'loyalty_members.app_user_id', 'users.id'] },
  openapi: { label: 'OpenAPI spec', color: '#1C1917', letter: '{}', mode: 'API description', blurb: 'Your own REST API', idFields: ['path param {customerId}', 'header X-Customer-Id'] },
  mcp: { label: 'MCP server', color: '#57534E', letter: 'M', mode: 'API description', blurb: 'Model Context Protocol server', idFields: ['tool arg customer_id'] },
  documents: { label: 'Document store', color: '#B45309', letter: 'D', mode: 'Documents', blurb: 'PDFs, policies, statements', idFields: ['metadata.user_id', 'metadata.customer_ref'] },
};

const healthTone = { healthy: 'safe', degraded: 'warn', error: 'danger' } as const;

function SourceLogo({ kind }: { kind: Connection['kind'] }) {
  return <span className="source-logo" style={{ background: kinds[kind].color }}>{kinds[kind].letter}</span>;
}

function SourceCard({ c, onOpen }: { c: Connection; onOpen: () => void }) {
  return (
    <button className="card source-card" onClick={onOpen} style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
      <div className="source-card__head">
        <SourceLogo kind={c.kind} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="source-card__name">{c.name}</div>
          <div className="subtle" style={{ fontSize: 12 }}>{kinds[c.kind].mode}</div>
        </div>
        <Badge tone={healthTone[c.health]} icon={c.health === 'healthy' ? 'check' : 'alert'}>
          {c.health === 'healthy' ? 'Healthy' : c.health === 'degraded' ? 'Degraded' : 'Error'}
        </Badge>
      </div>
      <dl>
        <dt>Last sync</dt><dd>{c.lastSync}</dd>
        <dt>Permission</dt><dd><Badge tone={c.permission === 'Read-Only' ? 'safe' : 'warn'}>{c.permission}</Badge></dd>
        <dt>Records</dt><dd>{c.records}</dd>
      </dl>
      <div className="mono subtle" style={{ fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.identity}</div>
      {c.note && <Callout tone="warn">{c.note}</Callout>}
    </button>
  );
}

function ConnectionDrawer({ c, onClose }: { c: Connection; onClose: () => void }) {
  const { slug, can } = useWorkspace();
  useCrumb(c.name);
  const [uid, setUid] = useState('usr_9821');
  const [result, setResult] = useState<Awaited<ReturnType<typeof tenantApi.testIdentity>> | null>(null);
  return (
    <Drawer wide title={c.name} subtitle={`${kinds[c.kind].mode} · ${c.mode}`} onClose={onClose}
      footer={<><button className="btn btn--danger" disabled={!can('edit')}>Disconnect</button><span className="spacer" /><button className="btn" disabled={!can('edit')}><Icon name="refresh" size={13} /> Re-sync now</button></>}>
      <div className="stack">
        <div className="row"><SourceLogo kind={c.kind} /><Badge tone={healthTone[c.health]}>{c.health}</Badge><Badge tone="outline" icon="globe">ca-central-1</Badge><Badge tone="outline">{c.permission}</Badge></div>
        {c.note && <Callout tone="warn"><b>Schema drift.</b> {c.note}. The new column is blocked from the agent until you review it in the semantic layer.</Callout>}
        <Card title="Identity mapping" description="How the signed user token matches records in this source">
          <div className="mapper">
            <div className="mapper__side"><div className="label">Login token</div><code>jwt.sub</code> <span className="subtle">(user_id)</span></div>
            <Icon name="arrowRight" className="mapper__arrow" size={20} />
            <div className="mapper__side"><div className="label">{kinds[c.kind].label}</div><code>{c.identity.split('→ ')[1]}</code></div>
          </div>
          <div className="input-group" style={{ marginTop: 14 }}>
            <input className="input input--mono" value={uid} onChange={(e) => setUid(e.target.value)} aria-label="Test user ID" />
            <button className="btn" onClick={async () => setResult(await tenantApi.testIdentity(slug, c.id, uid))}><Icon name="play" size={13} /> Test lookup</button>
          </div>
          {result && (result.ok ? (
            <div style={{ marginTop: 12 }}>
              <Callout tone="safe">Exactly <b>1 record</b> returned for <code>{uid}</code>. No other users’ rows are reachable.</Callout>
              <pre className="code" style={{ marginTop: 8 }}>{JSON.stringify(result.rows[0], null, 2)}</pre>
            </div>
          ) : <div style={{ marginTop: 12 }}><Callout tone="danger">No record found. Check the mapped field.</Callout></div>)}
        </Card>
        <Card title="Sync & cache">
          <div className="muted">{c.mode === 'Real-time pass-through' ? 'Each question queries this source live. Nothing is copied or cached.' : 'Documents are re-indexed every 6 hours and on webhook.'}</div>
        </Card>
      </div>
    </Drawer>
  );
}

function AddConnectionWizard({ onClose }: { onClose: () => void }) {
  const { slug, workspace, addChange } = useWorkspace();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Connection['kind']>('stripe');
  const [name, setName] = useState('');
  const [secret, setSecret] = useState('');
  const [field, setField] = useState(kinds.stripe.idFields[0]);
  const [uid, setUid] = useState('');
  const [tested, setTested] = useState<null | boolean>(null);
  const [mode, setMode] = useState<Connection['mode']>('Real-time pass-through');

  const oauth = kind === 'stripe' || kind === 'shopify';
  const canNext = step === 0 ? (oauth ? true : secret.length > 0) && name.length > 0 : step === 1 ? tested === true : true;

  const finish = async () => {
    await tenantApi.createConnection(slug, { kind, name, identity: `jwt.sub → ${field}`, mode, permission: 'Read-Only', health: 'healthy', lastSync: 'Just now', records: '—' });
    addChange('Connections', `Added ${kinds[kind].label} connection “${name}”`);
    mutate(['connections', slug]);
    onClose();
  };

  return (
    <Modal wide title="Add data connection" description="Read-only by default. You enable write actions separately, per endpoint." onClose={onClose}
      footer={
        <>
          {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}><Icon name="chevronLeft" size={14} /> Back</button>}
          <span className="spacer" />
          <button className="btn" onClick={onClose}>Cancel</button>
          {step < 2
            ? <button className="btn btn--primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue <Icon name="chevronRight" size={14} /></button>
            : <button className="btn btn--primary" onClick={finish}>Add connection</button>}
        </>
      }>
      <Stepper steps={['Credentials & residency', 'Identity mapping', 'Sync & cache']} current={step} />

      {step === 0 && (
        <div className="stack">
          <div className="option-grid" role="group" aria-label="Source type">
            {(Object.keys(kinds) as Connection['kind'][]).map((k) => (
              <button key={k} className="option" aria-pressed={kind === k} onClick={() => { setKind(k); setField(kinds[k].idFields[0]); setTested(null); }}>
                <SourceLogo kind={k} />
                <b>{kinds[k].label}</b>
                <small>{kinds[k].blurb}</small>
              </button>
            ))}
          </div>
          <div className="grid grid-2">
            <Field label="Connection name" htmlFor="cn"><input id="cn" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={`e.g. ${kinds[kind].label} (production)`} /></Field>
            {oauth ? (
              <Field label="Authorise" hint="Opens a new window. Oqadal requests read-only scopes.">
                <button className="btn"><Icon name="external" size={13} /> Connect with {kinds[kind].label}</button>
              </Field>
            ) : (
              <Field label={kind === 'postgres' ? 'Connection string (read-only user)' : kind === 'documents' ? 'Bucket or folder URL' : 'Spec URL or file'} htmlFor="sec"
                hint="Encrypted with this workspace’s key. Never shown again after saving.">
                <input id="sec" type={kind === 'postgres' ? 'password' : 'text'} className="input input--mono" value={secret} onChange={(e) => setSecret(e.target.value)}
                  placeholder={kind === 'postgres' ? 'postgresql://readonly@replica…' : 'https://…'} />
              </Field>
            )}
          </div>
          <Callout tone="info" icon="globe">Data from this source stays in <b>{workspace?.region}</b>. It isn’t copied outside the workspace region.</Callout>
        </div>
      )}

      {step === 1 && (
        <div className="stack">
          <Callout tone="warn" icon="lock"><b>Security gate.</b> This mapping decides which records belong to each logged-in customer. Test it with a real user ID before continuing.</Callout>
          <div className="mapper">
            <div className="mapper__side"><div className="label">Signed login token</div><code>jwt.sub</code><div className="subtle" style={{ fontSize: 12 }}>user_id from your backend</div></div>
            <Icon name="arrowRight" className="mapper__arrow" size={22} />
            <div className="mapper__side">
              <div className="label">{kinds[kind].label} field</div>
              <select className="select input--mono" value={field} onChange={(e) => { setField(e.target.value); setTested(null); }} aria-label="Matching field">
                {kinds[kind].idFields.map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
          </div>
          {field.includes('email') && <Callout tone="warn">Emails can change and be reused. Map a stable ID if you have one.</Callout>}
          <Field label="Test lookup" hint="Enter a user_id from your app. You should see exactly one customer.">
            <div className="input-group">
              <input className="input input--mono" value={uid} onChange={(e) => { setUid(e.target.value); setTested(null); }} placeholder="usr_9821" />
              <button className="btn" onClick={async () => setTested((await tenantApi.testIdentity(slug, 'new', uid)).ok)} disabled={!uid}><Icon name="play" size={13} /> Run</button>
            </div>
          </Field>
          {tested === true && (
            <>
              <Callout tone="safe">1 record matched <code>{uid}</code> via <code>{field}</code>.</Callout>
              <div className="table-wrap card"><table className="table"><thead><tr><th>{field.split('.').pop()}</th><th>email</th><th className="num">orders</th><th>created</th></tr></thead>
                <tbody><tr><td className="mono">{uid}</td><td>j•••@example.com <Badge tone="warn">masked</Badge></td><td className="num">23</td><td>2023-04-11</td></tr></tbody></table></div>
            </>
          )}
          {tested === false && <Callout tone="danger">No record matched. Check the field, or try another user ID.</Callout>}
        </div>
      )}

      {step === 2 && (
        <div className="stack">
          <div className="option-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {(['Real-time pass-through', 'Scheduled sync'] as const).map((m) => (
              <button key={m} className="option" aria-pressed={mode === m} onClick={() => setMode(m)}>
                <b>{m}</b>
                <small>{m === 'Real-time pass-through' ? 'Query the source live for every question. Always current; nothing stored. Best for payments and orders.' : 'Index on a schedule and on webhook. Needed for documents and slow sources.'}</small>
              </button>
            ))}
          </div>
          <Callout tone="info">The connection is added to your <b>draft</b>. It goes live only after you publish and the evaluation suite passes.</Callout>
        </div>
      )}
    </Modal>
  );
}

export function Connections() {
  const { slug, can } = useWorkspace();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data = [] } = useSWR(['connections', slug], () => tenantApi.connections(slug));
  const [adding, setAdding] = useState(false);
  const open = data.find((c) => c.id === id);

  return (
    <>
      <PageHead title="Data connections"
        description="Connect your systems three ways: pre-built connectors, an OpenAPI or MCP description, or a read-only database."
        actions={<button className="btn btn--primary" onClick={() => setAdding(true)} disabled={!can('edit')}><Icon name="plus" size={14} /> Add connection</button>} />
      <DemoBanner />
      <div className="grid grid-3">
        {data.map((c) => <SourceCard key={c.id} c={c} onOpen={() => navigate(`/w/${slug}/connections/${c.id}`)} />)}
        <button className="add-card" onClick={() => setAdding(true)} disabled={!can('edit')}>
          <Icon name="plus" size={22} />
          Add connection
          <span className="subtle" style={{ fontWeight: 400, fontSize: 12.5 }}>Stripe, Shopify, Postgres, OpenAPI, MCP, documents</span>
        </button>
      </div>
      {open && <ConnectionDrawer c={open} onClose={() => navigate(`/w/${slug}/connections`)} />}
      {adding && <AddConnectionWizard onClose={() => setAdding(false)} />}
    </>
  );
}
