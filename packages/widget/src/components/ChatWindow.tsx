import { useState, useRef, useEffect } from 'react';
import type { WidgetConfig, Conversation, Message } from '../types';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

interface ChatWindowProps {
  config: WidgetConfig;
  conversation: Conversation | null;
  isConnected: boolean;
  isTyping: boolean;
  onSend: (content: string) => void;
  onClose: () => void;
  onHandoff: () => void;
}

export function ChatWindow({
  config,
  conversation,
  isConnected,
  isTyping,
  onSend,
  onClose,
  onHandoff,
}: ChatWindowProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messages = conversation?.messages || [];

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus input when opened
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const content = input.trim();
    if (content && isConnected) {
      onSend(content);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleSuggestion = (question: string) => {
    if (isConnected) {
      onSend(question);
    }
  };

  return (
    <div className="aa-chat" role="dialog" aria-label="Chat window">
      {/* Header */}
      <header className="aa-chat__header">
        <div className="aa-chat__header-info">
          {config.theme?.logoUrl && (
            <img
              src={config.theme.logoUrl}
              alt=""
              className="aa-chat__logo"
            />
          )}
          <div>
            <h2 className="aa-chat__title">{config.theme?.name || 'Support'}</h2>
            <span className="aa-chat__status">
              {isConnected ? 'Online' : 'Connecting...'}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="aa-chat__close"
          aria-label="Close chat"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
          </svg>
        </button>
      </header>

      {/* Messages */}
      <div className="aa-chat__messages" role="log" aria-live="polite">
        {/* Greeting */}
        {messages.length === 0 && (
          <div className="aa-chat__greeting">
            <p>{config.greeting || 'Hi! How can I help you today?'}</p>
            {config.suggestedQuestions && config.suggestedQuestions.length > 0 && (
              <div className="aa-chat__suggestions">
                {config.suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSuggestion(q)}
                    className="aa-chat__suggestion"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Message list */}
        {messages.map(message => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {/* Typing indicator */}
        {isTyping && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="aa-chat__input-form">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="aa-chat__input"
          rows={1}
          disabled={!isConnected}
          aria-label="Message input"
        />
        <button
          type="submit"
          className="aa-chat__send"
          disabled={!input.trim() || !isConnected}
          aria-label="Send message"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </form>

      {/* Handoff option */}
      {conversation?.status === 'active' && messages.length > 2 && (
        <button onClick={onHandoff} className="aa-chat__handoff">
          Talk to a human
        </button>
      )}
    </div>
  );
}
