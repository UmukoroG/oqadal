import { useState, useEffect, useCallback, useRef } from 'react';
import type { WidgetConfig, Conversation, Message } from '../types';

interface UseChatResult {
  conversation: Conversation | null;
  sendMessage: (content: string) => void;
  isConnected: boolean;
  isTyping: boolean;
}

export function useChat(config: WidgetConfig): UseChatResult {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const apiUrl = config.apiUrl || 'http://localhost:3000';
  const wsUrl = config.wsUrl || apiUrl.replace('http', 'ws');

  // Create conversation
  const createConversation = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/api/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.userToken}`,
        },
        body: JSON.stringify({}),
      });

      if (!res.ok) throw new Error('Failed to create conversation');

      const data = await res.json();
      setConversation({
        id: data.id,
        messages: [],
        status: 'active',
      });

      return data.id;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      return null;
    }
  }, [apiUrl, config.userToken]);

  // Connect WebSocket
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    let conversationId = conversation?.id;

    if (!conversationId) {
      conversationId = await createConversation();
      if (!conversationId) return;
    }

    const ws = new WebSocket(`${wsUrl}/ws?token=${config.userToken}`);

    ws.onopen = () => {
      setIsConnected(true);
      ws.send(JSON.stringify({
        type: 'join_conversation',
        conversationId,
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleMessage(data);
    };

    ws.onclose = () => {
      setIsConnected(false);
      // Reconnect after delay
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  }, [wsUrl, config.userToken, conversation?.id, createConversation]);

  // Handle incoming WebSocket messages
  const handleMessage = useCallback((data: Record<string, unknown>) => {
    switch (data.type) {
      case 'message_sent':
        // User message acknowledged
        break;

      case 'assistant_start':
        setIsTyping(true);
        // Add placeholder message
        setConversation(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: data.id as string,
                role: 'assistant',
                content: '',
                createdAt: new Date(),
                isStreaming: true,
              },
            ],
          };
        });
        break;

      case 'assistant_chunk':
        // Update streaming message
        setConversation(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: prev.messages.map(msg =>
              msg.id === data.id
                ? { ...msg, content: msg.content + (data.chunk as string) }
                : msg
            ),
          };
        });
        break;

      case 'assistant_end':
        setIsTyping(false);
        // Finalize message
        setConversation(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: prev.messages.map(msg =>
              msg.id === data.id
                ? { ...msg, content: data.content as string, isStreaming: false }
                : msg
            ),
          };
        });
        break;

      case 'error':
        console.error('Chat error:', data.message);
        setIsTyping(false);
        break;
    }
  }, []);

  // Send message
  const sendMessage = useCallback((content: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    // Add user message immediately
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date(),
    };

    setConversation(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        messages: [...prev.messages, userMessage],
      };
    });

    // Send to server
    wsRef.current.send(JSON.stringify({
      type: 'send_message',
      content,
    }));

    setIsTyping(true);
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return {
    conversation,
    sendMessage,
    isConnected,
    isTyping,
  };
}
