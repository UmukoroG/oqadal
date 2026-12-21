import { Fragment, useMemo, useState } from 'react';
import useSWR, { mutate } from 'swr';
import { useNavigate, useParams } from 'react-router-dom';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, DemoBanner, Empty, PageHead, SearchInput, Tone } from '../../ui/kit';
import { Icon, IconName } from '../../ui/icons';
import { ChatMessage } from '../../ui/chat';
import { useWorkspace } from '../workspace';
import type { ConvStatus, Conversation, EvalCase, TraceStep } from '../../data/tenant-types';

const statusTone: Record<ConvStatus, Tone> = { Resolved: 'safe', Escalated: 'warn', 'Action Confirmed': 'info', Flagged: 'danger' };
const stepIcon: Record<TraceStep['kind'], IconName> = {
  identity: 'key', plan: 'database', compute: 'code', citations: 'file', guardrail: 'shield', action: 'zap', handoff: 'users',
};

function Trace({ steps }: { steps: TraceStep[] }) {
  let t = 0;
  return (
    <ol className="timeline">
      {steps.map((s, i) => {
        t += s.ms;
        return (
          <li className="tl-item" key={i}>
            <span className={`tl-dot ${s.status === 'warn' ? 'tl-dot--warn' : s.status === 'fail' ? 'tl-dot--danger' : ''}`}><Icon name={stepIcon[s.kind]} size={12} /></span>
            <div className="tl-head">
              <span className="tl-title">{s.title}</span>
              {s.status === 'warn' && <Badge tone="warn">Check</Badge>}
              <span className="tl-time">+{s.ms}ms · {t}ms</span>
            </div>
            <div className="tl-body">
              {s.detail}
              {s.kv && <dl className="kv">{s.kv.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>}
              {s.code && <pre className="code">{s.code.split('\n').map((line, j) => (
                <span key={j} className={line.includes('platform-injected') ? 'hl' : undefined}>{line}{'\n'}</span>
              ))}</pre>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Detail({ c }: { c: Conversation }) {
  const { slug } = useWorkspace();
  const [promoted, setPromoted] = useState(false);
  const promote = () => {
    const q = c.turns.find((t) => t.role === 'user')?.text ?? '';
    const ans = c.turns.find((t) => t.role === 'bot')?.text.replace(/\*\*/g, '') ?? '';
    const ec: EvalCase = { id: `ev_${c.id.slice(3)}`, userId: c.userId, question: q, expectedOutput: ans.slice(0, 60) + (ans.length > 60 ? '…' : ''), expectedTool: c.trace.find((s) => s.kind === 'plan' || s.kind === 'action')?.title ?? '—', citation: c.turns.flatMap((t) => t.cites ?? [])[0] ?? '—', lastResult: 'not-run', source: 'promoted' };
    mutate(['evals', slug], (cur: EvalCase[] = []) => (cur.some((x) => x.id === ec.id) ? cur : [...cur, ec]), { revalidate: false });
    setPromoted(true);
  };
  return (
    <div className="inspector__detail">
      <div className="inspector__detail-head">
        <span className="mono" style={{ fontWeight: 600 }}>{c.id}</span>
        <Badge tone={statusTone[c.status]}>{c.status}</Badge>
        <span className="subtle">{c.userId} · {c.started} · {(c.latencyMs / 1000).toFixed(2)}s</span>
        <span className="spacer" />
        <button className="btn btn--sm"><Icon name="flag" size={13} /> Flag answer</button>
        <button className="btn btn--primary btn--sm" onClick={promote} disabled={promoted}>
          <Icon name={promoted ? 'check' : 'flask'} size={13} /> {promoted ? 'Added to evaluations' : 'Promote to eval'}
        </button>
      </div>
      <div className="inspector__panes">
        <div className="inspector__pane">
          <div className="pane-label">Transcript</div>
          <div className="chat">{c.turns.map((t, i) => <ChatMessage key={i} turn={t} confirmed={t.confirm ? true : undefined} />)}</div>
        </div>
        <div className="inspector__pane">
          <div className="pane-label">Execution trace</div>
          <Trace steps={c.trace} />
          <div style={{ marginTop: 16 }}><Callout tone="info" icon="lock">This record is immutable. Access to this trace was logged to the audit ledger.</Callout></div>
        </div>
      </div>
    </div>
  );
}

const statuses: (ConvStatus | 'All')[] = ['All', 'Resolved', 'Escalated', 'Action Confirmed', 'Flagged'];

export function Conversations() {
  const { slug } = useWorkspace();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data = [] } = useSWR(['conversations', slug], () => tenantApi.conversations(slug));
  const [status, setStatus] = useState<ConvStatus | 'All'>('All');
  const [q, setQ] = useState('');
  const [slowOnly, setSlowOnly] = useState(false);

  const list = useMemo(() => data.filter((c) =>
    (status === 'All' || c.status === status) &&
    (!q || c.userId.includes(q.trim()) || c.firstQuestion.toLowerCase().includes(q.toLowerCase())) &&
    (!slowOnly || c.latencyMs > 4000)), [data, status, q, slowOnly]);
  const selected = data.find((c) => c.id === id) ?? list[0];

  return (
    <>
      <PageHead title="Conversation inspector" description="Every conversation, with the exact data the agent read and why. Records are immutable."
        actions={<button className="btn"><Icon name="upload" size={13} /> Export audit log</button>} />
      <DemoBanner />
      <div className="inspector">
        <div className="inspector__list">
          <div className="inspector__filters">
            <SearchInput value={q} onChange={setQ} placeholder="Search user ID or question" />
            <div className="row" style={{ gap: 6 }}>
              <select className="select" style={{ height: 30, flex: 1 }} value={status} onChange={(e) => setStatus(e.target.value as ConvStatus | 'All')} aria-label="Status">
                {statuses.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select className="select" style={{ height: 30, flex: 1 }} aria-label="Date range" defaultValue="7">
                <option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
              </select>
            </div>
            <label className="row subtle" style={{ fontSize: 12.5 }}><input type="checkbox" checked={slowOnly} onChange={(e) => setSlowOnly(e.target.checked)} /> Only slower than 4s</label>
          </div>
          <div className="inspector__items">
            {list.length === 0 && <Empty title="No conversations">Try a different filter.</Empty>}
            {list.map((c) => (
              <button key={c.id} className="conv-item" aria-current={c.id === selected?.id} onClick={() => navigate(`/w/${slug}/conversations/${c.id}`)}>
                <div className="conv-item__top"><Badge tone={statusTone[c.status]}>{c.status}</Badge><span className="spacer" /><span className="subtle" style={{ fontSize: 11.5 }}>{c.started.slice(5)}</span></div>
                <div className="conv-item__q">{c.firstQuestion}</div>
                <div className="conv-item__meta"><span className="mono">{c.userId}</span><span>{(c.latencyMs / 1000).toFixed(1)}s</span></div>
              </button>
            ))}
          </div>
        </div>
        {selected ? <Detail key={selected.id} c={selected} /> : <Empty title="Select a conversation" />}
      </div>
    </>
  );
}
