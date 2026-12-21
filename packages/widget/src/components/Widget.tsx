import { useState, useEffect, useCallback } from 'react';
import type { WidgetConfig, Message, Conversation } from '../types';
import { ChatWindow } from './ChatWindow';
import { WidgetButton } from './WidgetButton';
import { useChat } from '../hooks/useChat';
import '../styles/widget.css';

interface WidgetProps {
  config: WidgetConfig;
}

export function Widget({ config }: WidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { conversation, sendMessage, isConnected, isTyping } = useChat(config);

  // Listen for open/close events
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);

    window.addEventListener('accountagent:open', handleOpen);
    window.addEventListener('accountagent:close', handleClose);

    return () => {
      window.removeEventListener('accountagent:open', handleOpen);
      window.removeEventListener('accountagent:close', handleClose);
    };
  }, []);

  const handleToggle = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  const handleSend = useCallback((content: string) => {
    sendMessage(content);
  }, [sendMessage]);

  const handleHandoff = useCallback(() => {
    window.dispatchEvent(new CustomEvent('accountagent:handoff', {
      detail: { conversationId: conversation?.id }
    }));
  }, [conversation?.id]);

  const theme = {
    '--aa-primary': config.theme?.primaryColor || '#1F4E79',
    '--aa-bg': config.theme?.backgroundColor || '#ffffff',
    '--aa-text': config.theme?.textColor || '#1a1a1a',
    '--aa-font': config.theme?.fontFamily || 'system-ui, sans-serif',
    '--aa-radius': config.theme?.borderRadius || '12px',
  } as React.CSSProperties;

  const position = config.position || 'bottom-right';

  return (
    <div
      className={`aa-widget aa-widget--${position}`}
      style={theme}
      role="complementary"
      aria-label="Chat assistant"
    >
      {isOpen && (
        <ChatWindow
          config={config}
          conversation={conversation}
          isConnected={isConnected}
          isTyping={isTyping}
          onSend={handleSend}
          onClose={() => setIsOpen(false)}
          onHandoff={handleHandoff}
        />
      )}
      <WidgetButton
        isOpen={isOpen}
        onClick={handleToggle}
        name={config.theme?.name || 'Support'}
      />
    </div>
  );
}
