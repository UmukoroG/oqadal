import type { Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="aa-message aa-message--system">
        <p className="aa-message__content">{message.content}</p>
      </div>
    );
  }

  return (
    <div className={`aa-message aa-message--${message.role}`}>
      <div className="aa-message__bubble">
        <p className="aa-message__content">
          {message.content}
          {message.isStreaming && <span className="aa-message__cursor">|</span>}
        </p>

        {/* Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="aa-message__citations">
            <span className="aa-message__citations-label">Sources:</span>
            {message.citations.map((citation, i) => (
              <span key={i} className="aa-message__citation">
                {citation.source}
              </span>
            ))}
          </div>
        )}
      </div>

      <span className="aa-message__time">
        {formatTime(message.createdAt)}
      </span>
    </div>
  );
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}
