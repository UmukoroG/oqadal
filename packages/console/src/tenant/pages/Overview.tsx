import { useState } from 'react';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { tenantApi } from '../../api/tenant';
import { Badge, Card, Delta, DemoBanner, Kpi, PageHead, Segmented, fmtMoney, fmtNum, fmtPct } from '../../ui/kit';
import { SplitBar, StackedBars } from '../../ui/charts';
import { Icon } from '../../ui/icons';
import { useWorkspace } from '../workspace';

const fixLink: Record<string, { label: string; path: string }> = {
  connect: { label: 'Add connection', path: 'connections' },
  upload: { label: 'Upload document', path: 'semantic-layer?tab=documents' },
  policy: { label: 'Edit policies', path: 'policies' },
};

export function Overview() {
  const { slug } = useWorkspace();
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [cost, setCost] = useState<number | null>(null);
  const { data } = useSWR(['analytics', slug, days], () => tenantApi.analytics(slug, Number(days)));

  const costPerContact = cost ?? data?.costPerContact ?? 0;
  const saved = (data?.resolvedConversations ?? 0) * costPerContact;
  const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

  return (
    <>
      <PageHead
        title="Overview"
        description="How much routine support Oqadal is handling, and where it still needs help."
        actions={
          <Segmented label="Date range" value={days} onChange={setDays}
            options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
        }
      />
      <DemoBanner />

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <Kpi icon="target" label="Resolution rate"
          value={data ? fmtPct(data.resolutionRate) : '—'}
          foot={<>{data && <Delta value={data.resolutionDelta} />}<span>vs previous period</span><Badge tone="outline">Benchmark 40–60%</Badge></>} />
        <Kpi icon="dollar" label="Estimated support cost saved"
          value={data ? fmtMoney(saved) : '—'}
          foot={
            <>
              <span>{data ? fmtNum(data.resolvedConversations) : '—'} resolved ×</span>
              <label className="row" style={{ gap: 4 }}>
                <span className="sr-only">Cost per contact</span>
                $<input type="number" min={0} step={0.25} className="input" style={{ width: 64, height: 24, padding: '0 6px', fontSize: 12 }}
                  value={costPerContact} onChange={(e) => setCost(Number(e.target.value))} />
              </label>
              <span>per contact</span>
            </>
          } />
        <Kpi icon="check" label="Numeric answer accuracy"
          value={data ? fmtPct(data.accuracy) : '—'}
          foot={<>{data && <Delta value={data.accuracyDelta} />}<Badge tone={data && data.accuracy >= 98 ? 'safe' : 'warn'}>Target 98%+</Badge></>} />
        <Kpi icon="clock" label="Median time to first answer"
          value={data ? `${(data.medianFirstAnswerMs / 1000).toFixed(2)}s` : '—'}
          foot={<>{data && <Delta value={data.latencyDelta} invert />}<span>Target under 4s</span></>} />
      </div>

      <div className="grid grid-main-side">
        <Card title="Resolved by Oqadal vs handed off to a human" description={`Conversations per day, last ${days} days`}>
          {data ? (
            <StackedBars
              ariaLabel="Daily conversations resolved by Oqadal and handed off to a human"
              data={data.daily}
              xKey="date"
              formatX={fmtDay}
              series={[{ key: 'resolved', label: 'Resolved by Oqadal' }, { key: 'handedOff', label: 'Handed off to human' }]}
            />
          ) : <div style={{ height: 270 }} />}
        </Card>

        <div className="stack">
          <Card title="Time to first answer" description="Median breakdown per request">
            {data && <SplitBar parts={data.latency} />}
          </Card>
          <Card title="What’s live" description="Configuration serving production" flush>
            <ul className="list">
              <li><Icon name="plug" size={15} /><span style={{ flex: 1 }}>Data connections</span><Badge tone="warn" icon="alert">1 needs attention</Badge></li>
              <li><Icon name="shield" size={15} /><span style={{ flex: 1 }}>Rule pack</span><Badge tone="outline">E-Commerce / SaaS</Badge></li>
              <li><Icon name="flask" size={15} /><span style={{ flex: 1 }}>Evaluation suite</span><Badge tone="danger">1 failing</Badge></li>
            </ul>
          </Card>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <Card
          title="Top unanswered and escalated questions"
          description="Grouped by topic. Each one points to the fix most likely to close the gap."
          flush
        >
          <ul className="list">
            {data?.clusters.map((c) => (
              <li key={c.id} style={{ alignItems: 'flex-start' }}>
                <div style={{ minWidth: 64, textAlign: 'right' }}>
                  <div style={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{c.count}</div>
                  <div className="subtle" style={{ fontSize: 11.5 }}>customers</div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{c.topic}</div>
                  <div className="muted" style={{ fontSize: 13, fontStyle: 'italic' }}>“{c.sample}”</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}><Icon name="sparkle" size={12} /> {c.fix}</div>
                </div>
                <Link className="btn btn--sm" to={`/w/${slug}/${fixLink[c.fixType].path}`}>{fixLink[c.fixType].label}</Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
