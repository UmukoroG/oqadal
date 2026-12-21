import { useState } from 'react';
import useSWR from 'swr';
import { adminApi } from '../../api/admin';
import { Badge, Callout, Card, DemoBanner, Modal, PageHead, Tabs } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import type { Template } from '../../data/mock-admin';

const statusTone = { stable: 'safe', beta: 'info', draft: 'outline' } as const;

export function Catalog() {
  const { data = [] } = useSWR('admin-catalog', adminApi.catalog);
  const [tab, setTab] = useState<'connector' | 'rule-pack'>('connector');
  const [publishing, setPublishing] = useState<Template | null>(null);
  const rows = data.filter((t) => t.kind === tab);

  return (
    <>
      <PageHead title="Connector & rule pack library" description="Versioned templates shared by every tenant. Publishing an update never overwrites a tenant’s own overrides." />
      <DemoBanner />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'connector', label: 'Connector templates', icon: 'plug' }, { value: 'rule-pack', label: 'Industry rule packs', icon: 'shield' }]} />
      <Card flush>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Version</th><th>Status</th><th className="num">Tenants using</th><th className="num">Tenant overrides</th><th>Updated</th><th /></tr></thead>
            <tbody>{rows.map((t) => (
              <tr key={t.id}>
                <td style={{ fontWeight: 600 }}>{t.name}</td><td className="mono">v{t.version}</td>
                <td><Badge tone={statusTone[t.status]}>{t.status}</Badge></td>
                <td className="num">{t.tenants}</td><td className="num">{t.overrides}</td><td>{t.updated}</td>
                <td className="num"><button className="btn btn--sm" onClick={() => setPublishing(t)}><Icon name="upload" size={13} /> Publish update</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
      {publishing && (
        <Modal title={`Publish ${publishing.name} update`} description={`v${publishing.version} → next version`} onClose={() => setPublishing(null)}
          footer={<><span className="spacer" /><button className="btn" onClick={() => setPublishing(null)}>Cancel</button><button className="btn btn--primary" onClick={() => setPublishing(null)}>Publish to {publishing.tenants} tenant{publishing.tenants === 1 ? '' : 's'}</button></>}>
          <div className="stack">
            <Callout tone="info">Each tenant gets the update as a <b>draft</b>. It goes live only after their own evaluation suite passes.</Callout>
            {publishing.overrides > 0 && <Callout tone="warn">{publishing.overrides} tenant override{publishing.overrides > 1 ? 's' : ''} will be kept. Those tenants get a review notice for the fields they changed.</Callout>}
          </div>
        </Modal>
      )}
    </>
  );
}
