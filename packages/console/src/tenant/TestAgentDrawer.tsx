import { FormEvent, useEffect, useRef, useState } from 'react';
import { Drawer, Badge } from '../ui/kit';
import { Icon } from '../ui/icons';
import { ChatMessage, ChatTurn, Typing } from '../ui/chat';
import { testUsers } from '../data/mock-tenant';
import { useWorkspace } from './workspace';

// Scripted sandbox replies. The real drawer calls the agent runtime with the draft config
// and a sandbox token for the selected test user.
function reply(q: string): ChatTurn {
  const s = q.toLowerCase();
  if (/spen[dt]|total|how much/.test(s))
    return { role: 'bot', text: 'You spent **$312.40** in October across 4 orders. Your largest order was **$148.00** on Oct 12.', cites: ['4 orders', 'Total Spend metric'] };
  if (/cancel/.test(s))
    return { role: 'bot', text: 'Order **#T-1007** (Wool Scarf, $42.00) hasn’t shipped yet, so I can cancel it.', confirm: ['Cancel order #T-1007', 'Refund $42.00 to Visa ending 4242'] };
  if (/where|order|ship|track/.test(s))
    return { role: 'bot', text: 'Order **#T-1007** shipped with Canada Post and is due **Monday, Dec 21**.', cites: ['Order #T-1007'] };
  if (/point|loyalty|reward/.test(s))
    return { role: 'bot', text: 'You have **3,420 points** (Gold tier). I don’t have point expiry dates yet.', cites: ['loyalty_members'] };
  if (/return|refund policy|sale/.test(s))
    return { role: 'bot', text: 'Sale items can be returned within **14 days** for store credit. “Final Sale” items can’t be returned.', cites: ['Returns & Refunds Policy, p. 3'] };
  if (/lawyer|human|agent|person/.test(s))
    return { role: 'bot', text: 'I’ll pass you to our support team with this conversation attached, so you won’t need to repeat yourself.' };
  return { role: 'bot', text: 'I don’t have data to answer that yet. In production this question would be logged under “Unanswered”.' };
}

export function TestAgentDrawer({ onClose }: { onClose: () => void }) {
  const { draft, liveVersion } = useWorkspace();
  const [user, setUser] = useState(testUsers[0].id);
  const [config, setConfig] = useState<'draft' | 'live'>('draft');
  const [turns, setTurns] = useState<(ChatTurn & { confirmed?: boolean })[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns, busy]);

  const ask = (q: string) => {
    if (!q.trim() || busy) return;
    setTurns((t) => [...t, { role: 'user', text: q }]);
    setText('');
    setBusy(true);
    setTimeout(() => { setTurns((t) => [...t, reply(q)]); setBusy(false); }, 700);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };
  const settle = (i: number, ok: boolean) =>
    setTurns((t) => {
      const next = t.map((x, j) => (j === i ? { ...x, confirmed: ok } : x));
      return ok ? [...next, { role: 'bot', text: 'Done. Order **#T-1007** is cancelled. (Sandbox: no real order was changed.)' }] : next;
    });

  return (
    <Drawer
      title="Test agent"
      subtitle="Sandbox. Nothing here touches production data or sends anything to customers."
      onClose={onClose}
      footer={
        <form onSubmit={submit} style={{ display: 'flex', gap: 8, width: '100%' }}>
          <input className="input" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask as this test user…" aria-label="Message" />
          <button className="btn btn--primary btn--icon" aria-label="Send" disabled={busy}><Icon name="send" size={15} /></button>
        </form>
      }
    >
      <div className="stack" style={{ gap: 14 }}>
        <div className="grid grid-2" style={{ gap: 10 }}>
          <label className="field">
            <span className="label">Test user</span>
            <select className="select" value={user} onChange={(e) => { setUser(e.target.value); setTurns([]); }}>
              {testUsers.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="label">Configuration</span>
            <select className="select" value={config} onChange={(e) => { setConfig(e.target.value as 'draft' | 'live'); setTurns([]); }}>
              <option value="draft">Draft ({draft.length} unpublished change{draft.length === 1 ? '' : 's'})</option>
              <option value="live">Live v{liveVersion}</option>
            </select>
          </label>
        </div>
        <div className="row">
          <Badge tone="warn" icon="flask">Sandbox</Badge>
          <span className="mono subtle">sub: {user} · scope: read actions:low</span>
        </div>
        <hr style={{ border: 0, borderTop: '1px solid var(--border-default)', margin: 0 }} />
        {turns.length === 0 && (
          <div className="stack" style={{ gap: 10 }}>
            <p className="muted">Try a question this user might ask:</p>
            <div className="prompt-chips">
              {['How much did I spend in October?', 'Where is my order?', 'Cancel my last order', 'Can I return sale items?', 'How many points expire?'].map((p) => (
                <button key={p} onClick={() => ask(p)}>{p}</button>
              ))}
            </div>
          </div>
        )}
        <div className="chat" aria-live="polite">
          {turns.map((t, i) => (
            <ChatMessage key={i} turn={t} confirmed={t.confirmed} onConfirm={() => settle(i, true)} onCancel={() => settle(i, false)} />
          ))}
          {busy && <Typing />}
          <div ref={endRef} />
        </div>
      </div>
    </Drawer>
  );
}
