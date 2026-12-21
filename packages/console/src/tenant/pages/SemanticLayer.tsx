import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { useSearchParams } from 'react-router-dom';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, DemoBanner, Field, Modal, PageHead, Segmented, Tabs } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { useWorkspace } from '../workspace';
import type { ActionTool, Doc, Metric, RiskTier, SemanticTable, Visibility } from '../../data/tenant-types';

type Tab = 'tables' | 'documents' | 'actions';

const visLabel: Record<Visibility, string> = { visible: 'Visible to agent', masked: 'Masked (last 4 only)', blocked: 'Strictly blocked' };
const tierLabel: Record<RiskTier, string> = { read: 'Read', low: 'Low-risk write', medium: 'Medium-risk write', high: 'High-risk write' };
const tierRule: Record<RiskTier, string> = {
  read: 'Runs automatically within the customer’s scope',
  low: 'Customer confirms with an in-chat card',
  medium: 'In-chat confirmation plus a one-time code',
  high: 'Creates a human approval ticket. Never runs automatically',
};

function TablesTab({ tables: initial, metrics: initialMetrics }: { tables: SemanticTable[]; metrics: Metric[] }) {
  const { addChange, can } = useWorkspace();
  const ro = !can('edit');
  const [tables, setTables] = useState(initial);
  const [sel, setSel] = useState(initial[0]?.name);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [view, setView] = useState<'form' | 'yaml'>('form');
  const [newMetric, setNewMetric] = useState<Metric | null>(null);
  const t = tables.find((x) => x.name === sel)!;

  const update = (column: string, patch: Partial<SemanticTable['fields'][number]>, change: string) => {
    setTables((ts) => ts.map((x) => x.name !== sel ? x : { ...x, fields: x.fields.map((f) => f.column === column ? { ...f, ...patch } : f) }));
    addChange('Semantic layer', change);
  };

  const yaml = `table: ${t.name}\nsource: ${t.source}\nuser_key: ${t.fields.find((f) => f.userKey)?.column}\nfields:\n${t.fields
    .map((f) => `  - column: ${f.column}\n    label: "${f.label}"\n    visibility: ${f.visibility}`).join('\n')}\nmetrics:\n${metrics.filter((m) => m.table === t.name)
    .map((m) => `  - name: "${m.name}"\n    sql: ${m.sql}`).join('\n') || '  []'}`;

  return (
    <div className="stack">
      <div className="card split">
        <div className="split__left">
          <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-default)' }} className="pane-label">Tables & views</div>
          {tables.map((x) => (
            <button key={x.name} className="tree-item" aria-current={x.name === sel} onClick={() => setSel(x.name)}>
              <Icon name="database" size={15} />
              <span style={{ flex: 1 }}><span className="mono" style={{ display: 'block' }}>{x.name}</span><small>{x.source} · {x.rows} rows</small></span>
              {x.fields.some((f) => f.label === f.column) && <span className="dot dot--warn" title="Has unreviewed fields" />}
            </button>
          ))}
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="card__head">
            <div><h2 className="mono">{t.name}</h2><p>{t.description}</p></div>
            <div className="actions">
              <Segmented label="Editor view" value={view} onChange={setView} options={[{ value: 'form', label: 'Visual' }, { value: 'yaml', label: 'YAML' }]} />
            </div>
          </div>
          {view === 'yaml' ? (
            <div className="card__body"><pre className="code">{yaml}</pre></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Column</th><th>Business name</th><th>Visibility</th></tr></thead>
                <tbody>
                  {t.fields.map((f) => (
                    <tr key={f.column}>
                      <td>
                        <div className="mono">{f.column}</div>
                        <div className="subtle" style={{ fontSize: 11.5 }}>{f.type}{f.userKey && <> · <Badge tone="brand" icon="key">User key</Badge></>}</div>
                      </td>
                      <td>
                        <input className="input" style={{ height: 32 }} value={f.label} disabled={ro} aria-label={`Business name for ${f.column}`}
                          onChange={(e) => update(f.column, { label: e.target.value }, `Renamed ${t.name}.${f.column}`)} />
                      </td>
                      <td>
                        <select className={`vis-select vis--${f.visibility}`} value={f.visibility} disabled={ro || f.userKey} aria-label={`Visibility for ${f.column}`}
                          onChange={(e) => update(f.column, { visibility: e.target.value as Visibility }, `Set ${t.name}.${f.column} to “${visLabel[e.target.value as Visibility]}”`)}>
                          {(Object.keys(visLabel) as Visibility[]).map((v) => <option key={v} value={v}>{visLabel[v]}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Card title="Metrics" description="Canonical definitions. The agent uses these instead of writing its own maths."
        actions={<button className="btn btn--sm" disabled={ro} onClick={() => setNewMetric({ name: '', table: t.name, sql: '' })}><Icon name="plus" size={13} /> New metric</button>} flush>
        <table className="table">
          <thead><tr><th>Metric</th><th>Table</th><th>Definition</th></tr></thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.name}><td style={{ fontWeight: 600 }}>{m.name}</td><td className="mono">{m.table}</td><td><code className="code-inline">{m.sql}</code></td></tr>
            ))}
          </tbody>
        </table>
      </Card>

      {newMetric && (
        <Modal title="New metric" description="Defined once, reused in every answer." onClose={() => setNewMetric(null)}
          footer={<><span className="spacer" /><button className="btn" onClick={() => setNewMetric(null)}>Cancel</button>
            <button className="btn btn--primary" disabled={!newMetric.name || !newMetric.sql} onClick={() => {
              setMetrics((ms) => [...ms, newMetric]); addChange('Semantic layer', `Added metric “${newMetric.name}”`); setNewMetric(null);
            }}>Add metric</button></>}>
          <Field label="Name" htmlFor="mn"><input id="mn" className="input" value={newMetric.name} onChange={(e) => setNewMetric({ ...newMetric, name: e.target.value })} placeholder="e.g. Average Order Value" /></Field>
          <Field label="Table" htmlFor="mt">
            <select id="mt" className="select" value={newMetric.table} onChange={(e) => setNewMetric({ ...newMetric, table: e.target.value })}>{tables.map((x) => <option key={x.name}>{x.name}</option>)}</select>
          </Field>
          <Field label="SQL expression" htmlFor="ms" hint="Aggregate plus optional WHERE. The customer filter is always added by the platform; don’t include it.">
            <textarea id="ms" className="textarea input--mono" value={newMetric.sql} onChange={(e) => setNewMetric({ ...newMetric, sql: e.target.value })} placeholder="AVG(total_price_cents) / 100.0 WHERE financial_status = 'paid'" />
          </Field>
        </Modal>
      )}
    </div>
  );
}

function DocumentsTab({ docs: initial }: { docs: Doc[] }) {
  const { addChange, can } = useWorkspace();
  const [docs, setDocs] = useState(initial);
  const statusBadge = (s: Doc['status']) =>
    s === 'indexed' ? <Badge tone="safe" icon="check">Indexed</Badge> : s === 'indexing' ? <Badge tone="info" icon="refresh">Indexing</Badge> : <Badge tone="danger" icon="alert">Failed</Badge>;
  return (
    <Card title="Document knowledge base" description="Global documents are visible to every customer. Per-user documents are matched by user ID metadata."
      actions={<><button className="btn btn--sm" disabled={!can('edit')}><Icon name="refresh" size={13} /> Sync source</button>
        <button className="btn btn--primary btn--sm" disabled={!can('edit')} onClick={() => {
          const d: Doc = { id: `d${Date.now()}`, title: 'Fee Schedule 2027.pdf', type: 'PDF', scope: 'global', pages: 3, updated: '2026-12-19', status: 'indexing' };
          setDocs((x) => [d, ...x]); addChange('Documents', 'Uploaded “Fee Schedule 2027.pdf” (global)');
        }}><Icon name="upload" size={13} /> Upload</button></>} flush>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Document</th><th>Scope</th><th>Mapped by</th><th className="num">Pages</th><th>Updated</th><th>Status</th></tr></thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td><div className="row" style={{ flexWrap: 'nowrap' }}><Icon name="file" size={15} /><div><div style={{ fontWeight: 600 }}>{d.title}</div><div className="subtle" style={{ fontSize: 11.5 }}>{d.type}</div></div></div></td>
                <td>
                  <select className="vis-select" value={d.scope} disabled={!can('edit')} aria-label={`Scope of ${d.title}`}
                    onChange={(e) => { setDocs((x) => x.map((y) => y.id === d.id ? { ...y, scope: e.target.value as Doc['scope'] } : y)); addChange('Documents', `Changed scope of “${d.title}”`); }}>
                    <option value="global">Global tenant doc</option>
                    <option value="per-user">Per-user scoped</option>
                  </select>
                </td>
                <td className="mono subtle">{d.scope === 'per-user' ? d.mappedBy ?? 'metadata.user_id' : '—'}</td>
                <td className="num">{d.pages.toLocaleString()}</td>
                <td className="nowrap">{d.updated}</td>
                <td>{statusBadge(d.status)}{d.status === 'failed' && <div className="subtle" style={{ fontSize: 11.5, marginTop: 4 }}>1,204 files missing metadata.customer_ref</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ActionsTab({ actions: initial }: { actions: ActionTool[] }) {
  const { addChange, can } = useWorkspace();
  const [actions, setActions] = useState(initial);
  return (
    <div className="stack">
      <div className="risk-legend">
        {(Object.keys(tierLabel) as RiskTier[]).map((t) => (
          <div key={t}><span className={`badge risk--${t}`} style={{ border: 0 }}>{tierLabel[t]}</span><b>{actions.filter((a) => a.tier === t).length} actions</b>{tierRule[t]}</div>
        ))}
      </div>
      <Card title="API actions & risk matrix" description="Every endpoint imported from connectors, OpenAPI or MCP needs a risk tier before the agent can call it." flush>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Action</th><th>Endpoint</th><th>Source</th><th>Risk tier</th></tr></thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id}>
                  <td><div style={{ fontWeight: 600 }}>{a.name}</div><div className="subtle" style={{ fontSize: 12 }}>{a.description}</div></td>
                  <td className="mono">{a.endpoint}</td>
                  <td className="muted">{a.source}</td>
                  <td>
                    <select className={`risk-select risk--${a.tier}`} value={a.tier} disabled={!can('edit')} aria-label={`Risk tier for ${a.name}`}
                      onChange={(e) => {
                        const tier = e.target.value as RiskTier;
                        setActions((x) => x.map((y) => y.id === a.id ? { ...y, tier } : y));
                        addChange('Actions', `“${a.name}” → ${tierLabel[tier]}`);
                      }}>
                      {(Object.keys(tierLabel) as RiskTier[]).map((t) => <option key={t} value={t}>{tierLabel[t]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function SemanticLayer() {
  const { slug, can } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'tables';
  const { data } = useSWR(['semantic', slug], () => tenantApi.semanticLayer(slug));
  useEffect(() => { if (!['tables', 'documents', 'actions'].includes(tab)) setParams({}); }, [tab, setParams]);

  return (
    <>
      <PageHead title="Semantic layer & tool registry"
        description="Turn raw tables, documents and endpoints into plain business definitions the agent can use safely." />
      <DemoBanner />
      {!can('edit') && <div style={{ marginBottom: 16 }}><Callout tone="info" icon="lock">You’re viewing as an Analyst / Reviewer. Editing is disabled.</Callout></div>}
      <Tabs value={tab} onChange={(t) => setParams({ tab: t })} tabs={[
        { value: 'tables', label: 'Tables & metrics', icon: 'database' },
        { value: 'documents', label: 'Document knowledge base', icon: 'file' },
        { value: 'actions', label: 'API actions & risk', icon: 'zap' },
      ]} />
      {!data ? <div className="card" style={{ height: 400 }} /> :
        tab === 'tables' ? <TablesTab tables={data.tables} metrics={data.metrics} /> :
        tab === 'documents' ? <DocumentsTab docs={data.documents} /> :
        <ActionsTab actions={data.actions} />}
    </>
  );
}
