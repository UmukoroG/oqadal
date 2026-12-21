import { v4 as uuidv4 } from 'uuid';

export interface AgentRequest {
  tenantId: string;
  userId: string;
  conversationId: string;
  message: string;
  history: Array<{ role: string; content: string }>;
}

export interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  output: unknown;
}

export interface Citation {
  source: string;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface AgentResponse {
  content: string;
  citations?: Citation[];
  toolCalls?: ToolCall[];
}

const AGENT_URL = process.env.AGENT_URL || 'http://localhost:8000';

export async function sendToAgent(request: AgentRequest): Promise<AgentResponse> {
  try {
    const response = await fetch(`${AGENT_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tenant_id: request.tenantId,
        user_id: request.userId,
        conversation_id: request.conversationId,
        message: request.message,
        history: request.history,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Agent error:', error);
      throw new Error(`Agent error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to communicate with agent:', error);

    // Fallback response when agent is unavailable
    return {
      content: "I'm sorry, I'm having trouble processing your request right now. Please try again in a moment.",
      toolCalls: [],
      citations: [],
    };
  }
}

// For streaming responses via WebSocket
export async function* streamFromAgent(request: AgentRequest): AsyncGenerator<string> {
  try {
    const response = await fetch(`${AGENT_URL}/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tenant_id: request.tenantId,
        user_id: request.userId,
        conversation_id: request.conversationId,
        message: request.message,
        history: request.history,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Agent error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield decoder.decode(value, { stream: true });
    }
  } catch (error) {
    console.error('Streaming error:', error);
    yield JSON.stringify({ error: 'Stream failed' });
  }
}
