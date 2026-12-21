import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Modal, Badge, Callout } from '../ui/kit';
import { Icon } from '../ui/icons';
import { tenantApi } from '../api/tenant';
import { useWorkspace } from './workspace';

type Stage = 'review' | 'running' | 'done';

export function PublishModal({ onClose }: { onClose: () => void }) {
  const { slug, draft, discardDraft, liveVersion, versions, publish, rollback, can, quarantined, toggleQuarantine } = useWorkspace();
  const { data: cases = [] } = useSWR(['evals', slug], () => tenantApi.evaluations(slug));
  const [stage, setStage] = useState<Stage>('review');
  const [progress, setProgress] = useState(0);
  const [published, setPublished] = useState<number | null>(null);

  const gated = cases.filter((c) => !quarantined.has(c.id));
  const failures = gated.filter((c) => c.lastResult === 'fail');

  useEffect(() => {
    if (stage !== 'running') return;
    if (progress >= cases.length) { setStage('done'); return; }
    const t = setTimeout(() => setProgress((p) => p + 1), 140);
    return () => clearTimeout(t);
  }, [stage, progress, cases.length]);

  const nextVersion = Math.max(...versions.map((v) => v.v)) + 1;
  const canPublish = can('publish');

  const doPublish = async () => {
    const res = await tenantApi.publish(slug, draft.map((d) => d.label));
    publish(Math.max(res.version, nextVersion));
    setPublished(Math.max(res.version, nextVersion));
  };

  return (
    <Modal
      wide
      title={published ? `Published v${published}` : 'Publish changes to production'}
      description={published ? 'Production widgets pick up the new configuration within a minute.' : `Live configuration: v${liveVersion}. Drafts are tested in Sandbox, then must pass the evaluation suite.`}
      onClose={onClose}
      footer={
        published ? (
          <button className="btn btn--primary" style={{ marginLeft: 'auto' }} onClick={onClose}>Done</button>
        ) : (
          <>
            {draft.length > 0 && stage === 'review' && (
              <button className="btn btn--ghost btn--danger" onClick={discardDraft} disabled={!can('edit')}>Discard all drafts</button>
            )}
            <span className="spacer" />
            <button className="btn" onClick={onClose}>Cancel</button>
            {stage === 'review' && (
              <button className="btn btn--primary" disabled={draft.length === 0} onClick={() => { setProgress(0); setStage('running'); }}>
                <Icon name="flask" size={14} /> Run evaluation suite
              </button>
            )}
            {stage === 'done' && (
              <button
                className="btn btn--primary"
                disabled={failures.length > 0 || !canPublish}
                title={!canPublish ? 'Only Owners can publish to production' : undefined}
                onClick={doPublish}
              >
                Publish v{nextVersion}
              </button>
            )}
          </>
        )
      }
    >
      {published ? (
        <Callout tone="safe">v{published} is live. You can roll back to any earlier version from this dialog.</Callout>
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          <section>
            <div className="pane-label">Draft changes ({draft.length})</div>
            {draft.length === 0 ? (
              <p className="muted">No draft changes. Edits you make in any configuration screen show up here.</p>
            ) : (
              <ul className="change-list">
                {draft.map((c) => (
                  <li key={c.id}><Badge tone="outline">{c.area}</Badge><span>{c.label}</span></li>
                ))}
              </ul>
            )}
          </section>

          {stage !== 'review' && (
            <section>
              <div className="row" style={{ marginBottom: 8 }}>
                <div className="pane-label" style={{ margin: 0 }}>Evaluation suite</div>
                <span className="spacer" />
                <span className="subtle">{Math.min(progress, cases.length)} / {cases.length}</span>
              </div>
              <div className="progress"><span style={{ width: `${(Math.min(progress, cases.length) / Math.max(1, cases.length)) * 100}%` }} /></div>
              <div className="eval-run">
                {cases.slice(0, progress).map((c) => {
                  const q = quarantined.has(c.id);
                  const fail = c.lastResult === 'fail';
                  return (
                    <div key={c.id}>
                      <Icon name={fail ? (q ? 'eyeOff' : 'x') : 'check'} size={14} className={fail ? (q ? 'subtle' : '') : ''} />
                      <span className="mono subtle">{c.id}</span>
                      <span style={{ flex: 1 }}>{c.question}</span>
                      {fail && (q ? <Badge>Quarantined</Badge> : <Badge tone="danger">Failed</Badge>)}
                      {fail && canPublish && stage === 'done' && (
                        <button className="btn btn--sm" onClick={() => toggleQuarantine(c.id)}>{q ? 'Restore' : 'Quarantine'}</button>
                      )}
                    </div>
                  );
                })}
              </div>
              {stage === 'done' && (failures.length > 0 ? (
                <div style={{ marginTop: 12 }}>
                  <Callout tone="danger">
                    <b>{failures.length} test{failures.length > 1 ? 's' : ''} failed, so publishing is blocked.</b> Fix the configuration, or quarantine a known issue to exclude it from the gate.{' '}
                    <Link to={`/w/${slug}/evaluations`} onClick={onClose}>Open evaluations</Link>
                  </Callout>
                </div>
              ) : (
                <div style={{ marginTop: 12 }}>
                  <Callout tone="safe"><b>All {gated.length} gated tests passed.</b>{quarantined.size > 0 && ` ${quarantined.size} quarantined.`} Ready to publish.</Callout>
                </div>
              ))}
              {stage === 'done' && !canPublish && <div style={{ marginTop: 8 }}><Callout tone="info">Only Owners can publish to production. Ask an Owner to review and publish.</Callout></div>}
            </section>
          )}

          <section>
            <div className="pane-label">Version history</div>
            <ul className="change-list">
              {versions.map((v) => (
                <li key={v.v}>
                  <span className="mono" style={{ fontWeight: 600 }}>v{v.v}</span>
                  {v.v === liveVersion && <Badge tone="safe">Live</Badge>}
                  <span style={{ flex: 1, minWidth: 0 }} className="muted">{v.summary}</span>
                  <span className="subtle nowrap" style={{ fontSize: 12 }}>{v.by} · {v.date}</span>
                  {v.v !== liveVersion && (
                    <button className="btn btn--sm" disabled={!canPublish} onClick={() => rollback(v.v)}>
                      <Icon name="rotate" size={13} /> {v.v < liveVersion ? 'Roll back' : 'Restore'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Modal>
  );
}
