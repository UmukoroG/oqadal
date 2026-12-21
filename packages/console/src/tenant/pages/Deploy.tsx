import { CSSProperties, useEffect, useState } from 'react';
import useSWR from 'swr';
import { tenantApi } from '../../api/tenant';
import { Badge, Callout, Card, CopyButton, DemoBanner, Drawer, Field, PageHead, Segmented, Toggle } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { ChatMessage } from '../../ui/chat';
import { useWorkspace } from '../workspace';
import type { SigningKey, WidgetConfig } from '../../data/tenant-types';

const presets = ['#14532D', '#1D4ED8', '#7C3AED', '#B91C1C', '#0F766E', '#1C1917'];
const allLocales = ['en-CA', 'fr-CA', 'en-US'];

function Preview({ c, device }: { c: WidgetConfig; device: 'desktop' | 'mobile' }) {
  return (
    <div className={`widget ${device === 'mobile' ? 'widget--mobile' : ''}`} style={{ '--chat-primary': c.primary } as CSSProperties}>
      <div className="widget__head">
        <span className="widget__logo">{c.logo ? <img src={c.logo} alt="" /> : c.name.slice(0, 1)}</span>
        <div style={{ lineHeight: 1.2 }}><div style={{ fontWeight: 600 }}>{c.name || 'Assistant'}</div><div style={{ fontSize: 11.5, opacity: .8 }}>Answers from your account</div></div>
      </div>
      <div className="widget__body chat">
        <ChatMessage turn={{ role: 'bot', text: c.welcome }} />
        <div className="prompt-chips">{c.prompts.filter(Boolean).map((p) => <button key={p} tabIndex={-1}>{p}</button>)}</div>
        <ChatMessage turn={{ role: 'user', text: 'How much did I spend this month?' }} />
        <ChatMessage turn={{ role: 'bot', text: 'You spent **$312.40** in December across 4 orders.', cites: ['4 orders'] }} />
        <ChatMessage turn={{ role: 'bot', text: 'I can cancel order **#10482** for you.', confirm: ['Cancel order #10482', 'Refund $149.00'] }} onConfirm={() => undefined} onCancel={() => undefined} />
      </div>
      <div className="widget__input"><div>Ask about your account…</div><span className="widget__send"><Icon name="send" size={14} /></span></div>
    </div>
  );
}

function CredentialsDrawer({ keys: initial, onClose }: { keys: SigningKey[]; onClose: () => void }) {
  const { slug, can } = useWorkspace();
  const [keys, setKeys] = useState(initial);
  const snippet = `<script src="https://cdn.oqadal.com/widget.js"></script>
<script>
  Oqadal.init({
    workspace: "${slug}",
    userToken: await fetch("/api/agent-token").then(r => r.text()),
  });
</script>`;
  const payload = `{
  "sub": "usr_9821",          // your customer's ID
  "tenant": "${slug}",
  "scope": "read actions:low",
  "aud": "oqadal",
  "exp": 1766155200           // ≤ 15 minutes from now
}`;
  return (
    <Drawer wide title="Developer credentials" subtitle="Signing keys, embed snippet and token format" onClose={onClose}>
      <div className="stack">
        <Card title="RS256 verification keys" description="Your backend signs user tokens with the private key. Upload the public key here; Oqadal never sees the private key."
          actions={<button className="btn btn--sm" disabled={!can('keys')} title={!can('keys') ? 'Owners only' : undefined}
            onClick={() => setKeys((k) => [{ kid: `${slug.split('-')[0]}-2026-12b`, created: '2026-12-19', status: 'rotating', fingerprint: 'SHA256:d41a…09bc' }, ...k])}>
            <Icon name="rotate" size={13} /> Rotate</button>} flush>
          <table className="table">
            <thead><tr><th>Key ID</th><th>Fingerprint</th><th>Created</th><th>Status</th></tr></thead>
            <tbody>{keys.map((k) => (
              <tr key={k.kid}><td className="mono">{k.kid}</td><td className="mono subtle">{k.fingerprint}</td><td>{k.created}</td>
                <td><Badge tone={k.status === 'active' ? 'safe' : k.status === 'rotating' ? 'warn' : 'danger'}>{k.status === 'rotating' ? 'Rotating (both accepted)' : k.status}</Badge></td></tr>
            ))}</tbody>
          </table>
        </Card>
        {!can('keys') && <Callout tone="info" icon="lock">Only Owners can rotate signing keys.</Callout>}
        <div>
          <div className="row" style={{ marginBottom: 8 }}><b>Embed snippet</b><span className="spacer" /><CopyButton text={snippet} /></div>
          <pre className="code">{snippet}</pre>
        </div>
        <div>
          <div className="row" style={{ marginBottom: 8 }}><b>Sample JWT payload</b><span className="spacer" /><CopyButton text={payload} /></div>
          <pre className="code">{payload}</pre>
        </div>
      </div>
    </Drawer>
  );
}

export function Deploy() {
  const { slug, addChange, can } = useWorkspace();
  const ro = !can('edit');
  const { data } = useSWR(['deploy', slug], () => tenantApi.widget(slug));
  const [c, setC] = useState<WidgetConfig | null>(null);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [creds, setCreds] = useState(false);
  useEffect(() => { if (data && !c) setC(data.config); }, [data, c]);
  if (!c || !data) return <PageHead title="Widget studio & SDK setup" />;

  const set = (patch: Partial<WidgetConfig>, change: string) => { setC({ ...c, ...patch }); addChange('Widget', change); };

  return (
    <>
      <PageHead title="Widget studio & SDK setup" description="Brand the assistant your customers see, then embed it with a signed user token."
        actions={<button className="btn" onClick={() => setCreds(true)}><Icon name="key" size={14} /> Developer credentials</button>} />
      <DemoBanner />
      <div className="studio">
        <div className="stack">
          <Card title="Brand">
            <Field label="Primary colour">
              <div className="swatches">
                {presets.map((p) => (
                  <button key={p} className="swatch" style={{ background: p }} aria-label={`Use ${p}`} aria-pressed={c.primary.toLowerCase() === p.toLowerCase()} disabled={ro}
                    onClick={() => set({ primary: p }, 'Changed brand colour')} />
                ))}
                <input type="color" className="color-input" value={c.primary} disabled={ro} aria-label="Custom colour" onChange={(e) => set({ primary: e.target.value }, 'Changed brand colour')} />
                <span className="mono subtle">{c.primary.toUpperCase()}</span>
              </div>
            </Field>
            <Field label="Logo" hint="Square PNG or SVG, at least 64px.">
              <label className="btn" style={{ alignSelf: 'flex-start' }}>
                <Icon name="upload" size={13} /> Upload logo
                <input type="file" accept="image/png,image/svg+xml" hidden disabled={ro} onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) set({ logo: URL.createObjectURL(f) }, 'Uploaded widget logo');
                }} />
              </label>
            </Field>
            <Field label="Assistant name" htmlFor="an"><input id="an" className="input" value={c.name} disabled={ro} onChange={(e) => set({ name: e.target.value }, 'Renamed assistant')} /></Field>
            <Field label="Welcome message" htmlFor="wm"><textarea id="wm" className="textarea" value={c.welcome} disabled={ro} onChange={(e) => set({ welcome: e.target.value }, 'Edited welcome message')} /></Field>
            <Field label="Starter prompts" hint="Up to 3 chips shown before the first question.">
              <div className="stack" style={{ gap: 8 }}>
                {[0, 1, 2].map((i) => (
                  <input key={i} className="input" value={c.prompts[i] ?? ''} disabled={ro} placeholder={`Prompt ${i + 1}`} aria-label={`Starter prompt ${i + 1}`}
                    onChange={(e) => { const prompts = [...c.prompts]; prompts[i] = e.target.value; set({ prompts }, 'Edited starter prompts'); }} />
                ))}
              </div>
            </Field>
          </Card>
          <Card title="Languages & channels">
            <Field label="Supported locales">
              <div className="row">
                {allLocales.map((l) => (
                  <Toggle key={l} label={l} disabled={ro} checked={c.locales.includes(l)}
                    onChange={(v) => set({ locales: v ? [...c.locales, l] : c.locales.filter((x) => x !== l) }, `${v ? 'Enabled' : 'Disabled'} ${l}`)} />
                ))}
              </div>
            </Field>
            <Field label="Channels">
              <div className="stack" style={{ gap: 10 }}>
                <Toggle label="Web widget" checked={c.channels.web} disabled={ro} onChange={(v) => set({ channels: { ...c.channels, web: v } }, `${v ? 'Enabled' : 'Disabled'} web widget`)} />
                <Toggle label={<>React / mobile SDK <Badge tone="outline">Beta</Badge></>} checked={c.channels.sdk} disabled={ro} onChange={(v) => set({ channels: { ...c.channels, sdk: v } }, `${v ? 'Enabled' : 'Disabled'} mobile SDK`)} />
                <Toggle label={<>SMS / WhatsApp <Badge tone="outline">Coming soon</Badge></>} checked={c.channels.sms} disabled onChange={() => undefined} />
              </div>
            </Field>
          </Card>
        </div>

        <div className="preview-stage">
          <div className="row" style={{ width: '100%' }}>
            <b>Live preview</b><span className="spacer" />
            <Segmented label="Preview device" value={device} onChange={setDevice}
              options={[{ value: 'desktop', label: <><Icon name="monitor" size={13} /> Desktop</> }, { value: 'mobile', label: <><Icon name="phone" size={13} /> Mobile</> }]} />
          </div>
          <Preview c={c} device={device} />
          <span className="subtle" style={{ fontSize: 12 }}>Numbers, source pills and confirmation cards as your customers will see them.</span>
        </div>
      </div>
      {creds && <CredentialsDrawer keys={data.keys} onClose={() => setCreds(false)} />}
    </>
  );
}
