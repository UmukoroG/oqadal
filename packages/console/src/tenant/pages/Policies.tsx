import { FormEvent, useEffect, useState } from 'react';
import useSWR from 'swr';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, DemoBanner, PageHead, Toggle } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { useWorkspace } from '../workspace';
import type { Policies as P } from '../../data/tenant-types';

const packs = [
  { id: 'ecommerce', name: 'E-Commerce / SaaS', rules: ['Never promise delivery dates the carrier hasn’t given', 'Quote the returns policy verbatim', 'Refunds over $100 need human approval'] },
  { id: 'banking', name: 'Banking & Credit Unions', rules: ['No investment, tax or credit advice', 'Never reveal full account or card numbers', 'Disputes and fraud go straight to a human'] },
  { id: 'insurance', name: 'Insurance', rules: ['Quote policy wording verbatim with a citation', 'Never say whether a claim is covered', 'Licensed-advice topics always hand off'] },
  { id: 'health', name: 'Healthcare / Bookings', rules: ['No medical advice or diagnosis', 'Appointment details only for the patient', 'Distress signals hand off immediately'] },
];

function TopicList({ title, tone, items, onAdd, onRemove, disabled }: {
  title: string; tone: 'allow' | 'deny'; items: string[]; onAdd: (s: string) => void; onRemove: (s: string) => void; disabled: boolean;
}) {
  const [v, setV] = useState('');
  const submit = (e: FormEvent) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return (
    <Card title={title} description={tone === 'allow' ? 'The agent only answers questions in these areas.' : 'The agent declines and offers a human instead.'}>
      <div className="row" style={{ gap: 6, marginBottom: 12 }}>
        {items.map((t) => (
          <span key={t} className={`chip chip--${tone}`}>
            {t}
            {!disabled && <button onClick={() => onRemove(t)} aria-label={`Remove ${t}`}><Icon name="x" size={12} /></button>}
          </span>
        ))}
      </div>
      <form onSubmit={submit} className="input-group">
        <input className="input" value={v} onChange={(e) => setV(e.target.value)} placeholder={tone === 'allow' ? 'Add an allowed topic' : 'Add a forbidden topic'} disabled={disabled} aria-label={title} />
        <button className="btn" disabled={disabled || !v.trim()}>Add</button>
      </form>
    </Card>
  );
}

export function Policies() {
  const { slug, addChange, can } = useWorkspace();
  const ro = !can('edit');
  const { data } = useSWR(['policies', slug], () => tenantApi.policies(slug));
  const [p, setP] = useState<P | null>(null);
  useEffect(() => { if (data && !p) setP(data); }, [data, p]);
  if (!p) return <PageHead title="Guardrails, industry rules & handoff" />;

  const set = (patch: Partial<P>, change: string) => { setP({ ...p, ...patch }); addChange('Policies', change); };

  return (
    <>
      <PageHead title="Guardrails, industry rules & handoff" description="Compliance boundaries the agent can’t cross, and when it hands over to your team." />
      <DemoBanner />
      <div className="stack">
        <Card title="Industry rule pack" description="Non-negotiable constraints added to every conversation. Prairiestack maintains and versions these packs.">
          <div className="pack-grid" role="radiogroup" aria-label="Industry rule pack">
            {packs.map((k) => (
              <button key={k.id} role="radio" aria-checked={p.pack === k.id} className="option pack" aria-pressed={p.pack === k.id} disabled={ro}
                onClick={() => set({ pack: k.id }, `Rule pack → ${k.name}`)}>
                <div className="row"><b>{k.name}</b>{p.pack === k.id && <Badge tone="brand" icon="check">Active</Badge>}</div>
                <ul>{k.rules.map((r) => <li key={r}>{r}</li>)}</ul>
              </button>
            ))}
          </div>
        </Card>

        <div className="grid grid-2">
          <TopicList title="Allowed topics" tone="allow" items={p.allow} disabled={ro}
            onAdd={(s) => set({ allow: [...p.allow, s] }, `Allowed topic “${s}”`)}
            onRemove={(s) => set({ allow: p.allow.filter((x) => x !== s) }, `Removed allowed topic “${s}”`)} />
          <TopicList title="Forbidden topics" tone="deny" items={p.deny} disabled={ro}
            onAdd={(s) => set({ deny: [...p.deny, s] }, `Added “${s}” to deny list`)}
            onRemove={(s) => set({ deny: p.deny.filter((x) => x !== s) }, `Removed “${s}” from deny list`)} />
        </div>

        <div className="grid grid-main-side">
          <Card title="Escalation triggers" description="Any trigger hands the conversation to a human with full context." flush>
            <ul className="list">
              {p.triggers.map((t) => (
                <li key={t.id}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{t.label}</div>
                    <div className="subtle" style={{ fontSize: 12.5 }}>{t.detail}</div>
                    {t.id === 't2' && t.enabled && (
                      <div className="row" style={{ marginTop: 8 }}>
                        <label htmlFor="conf" className="muted" style={{ fontSize: 12.5 }}>Hand off when confidence is below</label>
                        <input id="conf" type="range" min={0.5} max={0.99} step={0.01} value={p.confidence} disabled={ro}
                          onChange={(e) => set({ confidence: Number(e.target.value) }, 'Changed handoff confidence threshold')} />
                        <span className="mono" style={{ fontWeight: 600 }}>{p.confidence.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  <Toggle checked={t.enabled} disabled={ro || t.id === 't4'}
                    label={<span className="sr-only">{t.label}</span>}
                    onChange={(v) => set({ triggers: p.triggers.map((x) => x.id === t.id ? { ...x, enabled: v } : x) }, `${v ? 'Enabled' : 'Disabled'} trigger “${t.label}”`)} />
                </li>
              ))}
            </ul>
          </Card>
          <div className="stack">
            <Card title="Helpdesk handoff" description="Where escalated conversations are sent." flush>
              <ul className="list">
                {p.helpdesk.map((h) => (
                  <li key={h.name}>
                    <span style={{ flex: 1, fontWeight: 500 }}>{h.name}</span>
                    {h.connected ? <Badge tone="safe" icon="check">Connected</Badge> : <button className="btn btn--sm" disabled={ro}>Connect</button>}
                  </li>
                ))}
              </ul>
            </Card>
            <Callout tone="info">High-risk actions always create an approval ticket. That trigger can’t be turned off.</Callout>
          </div>
        </div>
      </div>
    </>
  );
}
