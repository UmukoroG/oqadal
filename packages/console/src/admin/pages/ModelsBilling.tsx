import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { adminApi } from '../../api/admin';
import { Badge, Callout, Card, DemoBanner, Kpi, PageHead, fmtMoney } from '../../ui/kit';
import { LineChart, SplitBar } from '../../ui/charts';
import type { Route } from '../../data/mock-admin';

const MARGIN_TARGET = 70;

export function ModelsBilling() {
  const { data } = useSWR('admin-econ', adminApi.unitEconomics);
  const [routes, setRoutes] = useState<Route[]>([]);
  useEffect(() => { if (data) setRoutes(data.routes); }, [data]);
  if (!data) return <PageHead title="Model router & unit economics" />;

  const latest = data.cost[data.cost.length - 1].y;
  const margin = (1 - latest / data.avgPrice) * 100;
  const costShare = (latest / data.avgPrice) * 100;

  return (
    <>
      <PageHead title="Model router & unit economics" description="Which models handle each stage, and whether each resolved conversation stays profitable." />
      <DemoBanner />
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <Kpi label="Cost per resolved conversation" value={fmtMoney(latest, 3)} foot={<span>Model + infra, today</span>} />
        <Kpi label="Average usage fee" value={fmtMoney(data.avgPrice, 2)} foot={<span>Range $0.25–$0.75</span>} />
        <Kpi label="Gross margin" value={`${margin.toFixed(1)}%`} foot={<Badge tone={margin >= MARGIN_TARGET ? 'safe' : 'danger'}>Target {MARGIN_TARGET}%+</Badge>} />
        <Kpi label="Model cost share of price" value={`${costShare.toFixed(1)}%`} foot={<Badge tone={costShare < 20 ? 'safe' : 'warn'}>Target under 20%</Badge>} />
      </div>

      <div className="grid grid-main-side">
        <Card title="Cost per resolved conversation" description="Last 30 days, all tenants, CAD">
          <LineChart data={data.cost} label="Cost per resolution" format={(v) => `$${v.toFixed(3)}`}
            reference={{ value: data.avgPrice * (1 - MARGIN_TARGET / 100), label: `${MARGIN_TARGET}% margin line · $${(data.avgPrice * (1 - MARGIN_TARGET / 100)).toFixed(2)}` }}
            ariaLabel="Cost per resolved conversation over the last 30 days, below the 70% margin line" />
        </Card>
        <Card title="Where the cost goes" description="Share of cost per resolved conversation">
          <SplitBar parts={data.breakdown} unit="%" />
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <Card title="Model routing matrix" description="Global defaults. Changes roll out to tenants without overrides." flush>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Stage</th><th>Provider</th><th>Model</th><th>Fallback</th><th className="num">p50 latency</th><th className="num">$/1k tokens</th></tr></thead>
              <tbody>{routes.map((r, i) => (
                <tr key={r.stage}>
                  <td style={{ fontWeight: 600 }}>{r.stage}</td>
                  <td>
                    <select className="vis-select" value={r.provider} aria-label={`Provider for ${r.stage}`}
                      onChange={(e) => setRoutes(routes.map((x, j) => (j === i ? { ...x, provider: e.target.value } : x)))}>
                      {data.providers.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="mono">{r.model}</td><td className="muted">{r.fallback}</td>
                  <td className="num">{r.p50}ms</td><td className="num mono">{r.costPer1k.toFixed(4)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <Card title="Per-tenant overrides" flush>
          <table className="table">
            <thead><tr><th>Tenant</th><th>Stage</th><th>Provider</th></tr></thead>
            <tbody>{data.overrides.map((o) => (
              <tr key={o.tenant + o.stage}><td><div style={{ fontWeight: 600 }}>{o.tenant}</div><div className="subtle" style={{ fontSize: 12 }}>{o.reason}</div></td><td>{o.stage}</td><td>{o.provider}</td></tr>
            ))}</tbody>
          </table>
        </Card>
        <Card title="Margin by tenant (30d)" flush>
          <table className="table">
            <thead><tr><th>Tenant</th><th className="num">Resolved</th><th className="num">Cost / res.</th><th className="num">Fee</th><th className="num">Margin</th></tr></thead>
            <tbody>{data.byTenant.map((t) => {
              const m = (1 - t.costPer / t.price) * 100;
              return (
                <tr key={t.tenant}><td>{t.tenant}</td><td className="num">{t.resolved.toLocaleString()}</td><td className="num">{fmtMoney(t.costPer, 3)}</td><td className="num">{fmtMoney(t.price, 2)}</td>
                  <td className="num"><Badge tone={m >= MARGIN_TARGET ? 'safe' : 'danger'}>{m.toFixed(0)}%</Badge></td></tr>
              );
            })}</tbody>
          </table>
        </Card>
      </div>
      <div style={{ marginTop: 16 }}><Callout tone="info">Tenants below the margin target usually need a smaller planning model or more caching, not a price change.</Callout></div>
    </>
  );
}
