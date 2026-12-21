import { Fragment, ReactNode } from 'react';
import { Icon } from './icons';

/** Renders **bold** segments; everything else is plain text (no HTML injection). */
export function rich(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>,
  );
}

export interface ChatTurn {
  role: 'user' | 'bot';
  text: string;
  cites?: string[];
  confirm?: string[];
}

export function ChatMessage({ turn, onConfirm, onCancel, confirmed }: {
  turn: ChatTurn; onConfirm?: () => void; onCancel?: () => void; confirmed?: boolean;
}) {
  return (
    <div className={`msg msg--${turn.role}`}>
      {rich(turn.text)}
      {turn.cites && turn.cites.length > 0 && (
        <div className="cite-pills">
          {turn.cites.map((c) => (
            <span className="cite-pill" key={c}><Icon name="file" size={11} />{c}</span>
          ))}
        </div>
      )}
      {turn.confirm && (
        <div className="confirm-card">
          <div className="confirm-card__title"><Icon name="lock" size={12} /> Confirm this change</div>
          <ul>{turn.confirm.map((c) => <li key={c}>{c}</li>)}</ul>
          {confirmed === undefined ? (
            <div className="row">
              <button className="btn btn--primary btn--sm" style={{ background: 'var(--chat-primary, var(--brand-primary))', borderColor: 'transparent' }} onClick={onConfirm}>Yes, confirm</button>
              <button className="btn btn--sm" onClick={onCancel}>Cancel</button>
            </div>
          ) : (
            <span className={`badge ${confirmed ? 'badge--safe' : ''}`}>{confirmed ? 'Confirmed' : 'Cancelled'}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function Typing() {
  return <div className="typing" aria-label="Agent is typing"><i /><i /><i /></div>;
}
