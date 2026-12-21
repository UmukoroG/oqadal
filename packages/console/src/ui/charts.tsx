import { useMemo, useState } from 'react';

// Series colours are validated with the dataviz palette validator (light mode):
// adjacent CVD ΔE ≥ 20, normal-vision ΔE ≥ 22, all ≥ 3:1 on white.
export const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];

export interface Series { key: string; label: string }

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/** Vertical stacked bars over time, with hover tooltip, legend and a table view. */
export function StackedBars<T extends Record<string, number | string>>({
  data, xKey, series, height = 240, formatX = String, ariaLabel,
}: {
  data: T[]; xKey: keyof T; series: Series[]; height?: number; formatX?: (v: string) => string; ariaLabel: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const W = 720, H = height, padL = 40, padB = 24, padT = 8;
  const totals = data.map((d) => series.reduce((s, k) => s + Number(d[k.key]), 0));
  const max = niceMax(Math.max(...totals));
  const plotW = W - padL, plotH = H - padB - padT;
  const step = plotW / data.length;
  const barW = Math.max(4, Math.min(22, step * 0.62));
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];
  const labelEvery = Math.ceil(data.length / 8);

  return (
    <div className="chart">
      <div className="row" style={{ marginBottom: 12 }}>
        <div className="legend">
          {series.map((s, i) => (
            <span key={s.key}><i style={{ background: SERIES[i] }} />{s.label}</span>
          ))}
        </div>
        <span className="spacer" />
        <button className="btn btn--ghost btn--sm" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}>
          {asTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {asTable ? (
        <div className="table-wrap" style={{ maxHeight: H + 20, overflowY: 'auto' }}>
          <table className="table">
            <thead><tr><th>Date</th>{series.map((s) => <th key={s.key} className="num">{s.label}</th>)}<th className="num">Total</th></tr></thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={String(d[xKey])}>
                  <td>{formatX(String(d[xKey]))}</td>
                  {series.map((s) => <td key={s.key} className="num">{Number(d[s.key]).toLocaleString()}</td>)}
                  <td className="num">{totals[i].toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
            {ticks.map((t) => (
              <g key={t}>
                <line className="gridline" x1={padL} x2={W} y1={y(t)} y2={y(t)} />
                <text className="axis-label" x={padL - 8} y={y(t) + 4} textAnchor="end">{t >= 1000 ? `${(t / 1000).toFixed(t % 1000 ? 1 : 0)}k` : t}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = padL + step * i + step / 2;
              let acc = 0;
              const segs = series.map((s, si) => {
                const v = Number(d[s.key]);
                const y0 = y(acc), y1 = y(acc + v);
                acc += v;
                const h = Math.max(0, y0 - y1 - (si > 0 ? 2 : 0)); // 2px surface gap between stacked fills
                const isTop = si === series.length - 1;
                return { key: s.key, x: cx - barW / 2, y: y1, h, color: SERIES[si], isTop };
              });
              return (
                <g key={String(d[xKey])} opacity={hover === null || hover === i ? 1 : 0.55}>
                  {segs.map((g) => g.h > 0 && (
                    g.isTop
                      ? <path key={g.key} fill={g.color} d={`M${g.x},${g.y + g.h} v${-(g.h - Math.min(4, g.h))} q0,${-Math.min(4, g.h)} ${Math.min(4, barW / 2)},${-Math.min(4, g.h)} h${barW - 2 * Math.min(4, barW / 2)} q${Math.min(4, barW / 2)},0 ${Math.min(4, barW / 2)},${Math.min(4, g.h)} v${g.h - Math.min(4, g.h)} z`} />
                      : <rect key={g.key} x={g.x} y={g.y} width={barW} height={g.h} fill={g.color} />
                  ))}
                  <rect className="hit" x={padL + step * i} y={padT} width={step} height={plotH}
                    onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
                  {i % labelEvery === 0 && (
                    <text className="axis-label" x={cx} y={H - 6} textAnchor="middle">{formatX(String(d[xKey]))}</text>
                  )}
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div className="tooltip" style={{ left: `${((padL + step * hover + step / 2) / W) * 100}%`, top: `${(y(totals[hover]) / H) * 100}%` }}>
              <div className="tooltip__title">{formatX(String(data[hover][xKey]))}</div>
              {series.map((s, i) => (
                <div className="tooltip__row" key={s.key}><span><i style={{ background: SERIES[i] }} />{s.label}</span><b>{Number(data[hover][s.key]).toLocaleString()}</b></div>
              ))}
              <div className="tooltip__row"><span>Total</span><b>{totals[hover].toLocaleString()}</b></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** One horizontal bar split into parts (e.g. a latency breakdown), legend doubles as value labels. */
export function SplitBar({ parts, unit = 'ms' }: { parts: { label: string; value: number }[]; unit?: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div>
      <div className="hbar" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}${unit}`).join(', ')}>
        {parts.map((p, i) => (
          <span key={p.label} title={`${p.label}: ${p.value}${unit}`} style={{ width: `${(p.value / total) * 100}%`, background: SERIES[i % SERIES.length] }} />
        ))}
      </div>
      <div className="legend" style={{ marginTop: 10, fontSize: 12 }}>
        {parts.map((p, i) => (
          <span key={p.label}><i style={{ background: SERIES[i % SERIES.length] }} />{p.label} <b style={{ color: 'var(--text-primary)' }}>{p.value}{unit}</b></span>
        ))}
      </div>
    </div>
  );
}

/** Single-series line with crosshair tooltip and an optional reference line. */
export function LineChart({
  data, height = 200, format = (v: number) => String(v), reference, ariaLabel, label,
}: {
  data: { x: string; y: number }[]; height?: number; format?: (v: number) => string;
  reference?: { value: number; label: string }; ariaLabel: string; label: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = height, padL = 48, padB = 24, padT = 10;
  const { min, max } = useMemo(() => {
    const vals = data.map((d) => d.y).concat(reference ? [reference.value] : []);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.15 || 1;
    return { min: lo - pad, max: hi + pad };
  }, [data, reference]);
  const plotW = W - padL, plotH = H - padB - padT;
  const x = (i: number) => padL + (i / (data.length - 1)) * plotW;
  const y = (v: number) => padT + plotH - ((v - min) / (max - min)) * plotH;
  const d = data.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.y)}`).join(' ');
  const ticks = [min + (max - min) * 0.1, (min + max) / 2, max - (max - min) * 0.1];
  const labelEvery = Math.ceil(data.length / 7);

  return (
    <div className="chart" style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - padL) / plotW) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="gridline" x1={padL} x2={W} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={padL - 8} y={y(t) + 4} textAnchor="end">{format(t)}</text>
          </g>
        ))}
        {reference && (
          <g>
            <line x1={padL} x2={W} y1={y(reference.value)} y2={y(reference.value)} stroke="var(--text-muted)" strokeDasharray="4 4" />
            <text className="axis-label" x={W} y={y(reference.value) - 6} textAnchor="end">{reference.label}</text>
          </g>
        )}
        <path d={d} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
        {data.map((p, i) => i % labelEvery === 0 && (
          <text key={p.x} className="axis-label" x={x(i)} y={H - 6} textAnchor="middle">{p.x}</text>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} stroke="var(--border-strong)" />
            <circle cx={x(hover)} cy={y(data[hover].y)} r={4.5} fill="var(--series-1)" stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].y) / H) * 100}%` }}>
          <div className="tooltip__title">{data[hover].x}</div>
          <div className="tooltip__row"><span><i style={{ background: 'var(--series-1)' }} />{label}</span><b>{format(data[hover].y)}</b></div>
        </div>
      )}
    </div>
  );
}
