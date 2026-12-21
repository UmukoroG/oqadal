import { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, DemoBanner, Field, Kpi, Modal, PageHead } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { testUsers } from '../../data/mock-tenant';
import { useWorkspace } from '../workspace';
import type { EvalCase } from '../../data/tenant-types';

const blank: Omit<EvalCase, 'id' | 'lastResult' | 'source'> = { userId: testUsers[0].id, question: '', expectedOutput: '', expectedTool: '', citation: '' };

export function Evaluations() {
  const { slug, quarantined, toggleQuarantine, can, addChange } = useWorkspace();
  const { data = [] } = useSWR(['evals', slug], () => tenantApi.evaluations(slug));
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>('Today 08:00 (scheduled)');
  const [draft, setDraft] = useState<typeof blank | null>(null);

  const failing = data.filter((c) => c.lastResult === 'fail' && !quarantined.has(c.id));
  const passing = data.filter((c) => c.lastResult === 'pass').length;

  const run = async () => {
    setRunning(true);
    await tenantApi.runEvaluations(slug);
    mutate(['evals', slug], (cur: EvalCase[] = []) => cur.map((c) => (c.lastResult === 'not-run' ? { ...c, lastResult: 'pass' as const } : c)), { revalidate: false });
    setRunning(false);
    setLastRun('Just now (manual)');
  };

  return (
    <>
      <PageHead title="Evaluation suite"
        description="Regression tests that must pass before any draft can be published to production."
        actions={<>
          <button className="btn" onClick={() => setDraft(blank)} disabled={!can('edit')}><Icon name="plus" size={14} /> Add test</button>
          <button className="btn btn--primary" onClick={run} disabled={running}><Icon name={running ? 'refresh' : 'play'} size={13} /> {running ? 'Running…' : 'Run all against draft'}</button>
        </>} />
      <DemoBanner />
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <Kpi label="Test cases" value={data.length} foot={<span>{data.filter((c) => c.source === 'promoted').length} promoted from real conversations</span>} />
        <Kpi label="Passing" value={passing} foot={<Badge tone="safe">{data.length ? Math.round((passing / data.length) * 100) : 0}%</Badge>} />
        <Kpi label="Blocking publish" value={failing.length} foot={failing.length ? <Badge tone="danger">Publish blocked</Badge> : <Badge tone="safe">Clear to publish</Badge>} />
        <Kpi label="Last run" value={<span style={{ fontSize: 18 }}>{lastRun}</span>} foot={<span>Also runs on every publish</span>} />
      </div>
      {failing.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <Callout tone="danger"><b>{failing[0].id} is failing:</b> “{failing[0].question}”. The <code className="code-inline">points_expiry</code> field is Strictly Blocked, so the agent can’t answer. Make it visible in the semantic layer, or quarantine the test if that’s intended.</Callout>
        </div>
      )}
      <Card flush>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>ID</th><th>Test user</th><th>Question</th><th>Expected output</th><th>Expected tool</th><th>Required citation</th><th>Result</th><th /></tr></thead>
            <tbody>
              {data.map((c) => {
                const q = quarantined.has(c.id);
                return (
                  <tr key={c.id}>
                    <td className="mono">{c.id}{c.source === 'promoted' && <div><Badge tone="info">Promoted</Badge></div>}</td>
                    <td className="mono">{c.userId}</td>
                    <td style={{ maxWidth: 260 }}>{c.question}</td>
                    <td className="mono" style={{ maxWidth: 200 }}>{c.expectedOutput}</td>
                    <td className="muted">{c.expectedTool}</td>
                    <td className="muted">{c.citation}</td>
                    <td>
                      {q ? <Badge icon="eyeOff">Quarantined</Badge>
                        : c.lastResult === 'pass' ? <Badge tone="safe" icon="check">Pass</Badge>
                        : c.lastResult === 'fail' ? <Badge tone="danger" icon="x">Fail</Badge>
                        : <Badge>Not run</Badge>}
                    </td>
                    <td className="num">
                      {c.lastResult === 'fail' && can('publish') && (
                        <button className="btn btn--sm" onClick={() => toggleQuarantine(c.id)}>{q ? 'Restore' : 'Quarantine'}</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {draft && (
        <Modal title="Add test case" description="Runs against a sandbox test user on every publish." onClose={() => setDraft(null)}
          footer={<><span className="spacer" /><button className="btn" onClick={() => setDraft(null)}>Cancel</button>
            <button className="btn btn--primary" disabled={!draft.question || !draft.expectedOutput} onClick={() => {
              const ec: EvalCase = { ...draft, id: `ev_${String(data.length + 1).padStart(2, '0')}`, lastResult: 'not-run', source: 'manual' };
              mutate(['evals', slug], (cur: EvalCase[] = []) => [...cur, ec], { revalidate: false });
              addChange('Evaluations', `Added test “${draft.question}”`);
              setDraft(null);
            }}>Add test</button></>}>
          <Field label="Test user" htmlFor="tu">
            <select id="tu" className="select" value={draft.userId} onChange={(e) => setDraft({ ...draft, userId: e.target.value })}>
              {testUsers.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </Field>
          <Field label="Question" htmlFor="tq"><input id="tq" className="input" value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} placeholder="How much did I spend in November?" /></Field>
          <div className="grid grid-2" style={{ marginTop: 16 }}>
            <Field label="Expected output" htmlFor="to" hint="Exact number or key phrase"><input id="to" className="input input--mono" value={draft.expectedOutput} onChange={(e) => setDraft({ ...draft, expectedOutput: e.target.value })} placeholder="$412.80" /></Field>
            <Field label="Expected tool call" htmlFor="tt"><input id="tt" className="input" value={draft.expectedTool} onChange={(e) => setDraft({ ...draft, expectedTool: e.target.value })} placeholder="metric: Total Spend" /></Field>
          </div>
          <Field label="Required citation" htmlFor="tc"><input id="tc" className="input" value={draft.citation} onChange={(e) => setDraft({ ...draft, citation: e.target.value })} placeholder="charges rows" /></Field>
        </Modal>
      )}
    </>
  );
}
