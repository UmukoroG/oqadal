import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { verifyDevToken, verifyToken, TokenPayload } from '../identity/jwt.js';
import { query, queryOne } from '../db/pool.js';
import { streamFromAgent } from '../services/agent.js';

interface AuthenticatedSocket extends WebSocket {
  id: string;
  auth?: TokenPayload;
  tenantId?: string;
  userId?: string;
  conversationId?: string;
  isAlive: boolean;
}

const clients = new Map<string, AuthenticatedSocket>();

export function setupWebSocket(server: HttpServer) {
  const wss = new WebSocketServer({
    server,
    path: '/ws',
  });

  // Heartbeat to detect dead connections
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const socket = ws as AuthenticatedSocket;
      if (!socket.isAlive) {
        clients.delete(socket.id);
        return socket.terminate();
      }
      socket.isAlive = false;
      socket.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', async (ws: WebSocket, req) => {
    const socket = ws as AuthenticatedSocket;
    socket.id = uuidv4();
    socket.isAlive = true;

    socket.on('pong', () => {
      socket.isAlive = true;
    });

    // Extract token from query string
    const url = new URL(req.url || '', 'http://localhost');
    const token = url.searchParams.get('token');

    if (!token) {
      socket.send(JSON.stringify({ type: 'error', message: 'Missing token' }));
      socket.close(4001, 'Unauthorized');
      return;
    }

    try {
      let payload: TokenPayload;

      if (process.env.NODE_ENV === 'development') {
        try {
          payload = verifyDevToken(token);
        } catch {
          payload = await verifyToken(token);
        }
      } else {
        payload = await verifyToken(token);
      }

      socket.auth = payload;
      socket.tenantId = payload.tenant_id;
      socket.userId = payload.user_id;
      clients.set(socket.id, socket);

      socket.send(JSON.stringify({
        type: 'connected',
        socketId: socket.id,
      }));
    } catch (error) {
      socket.send(JSON.stringify({ type: 'error', message: 'Invalid token' }));
      socket.close(4001, 'Unauthorized');
      return;
    }

    socket.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleMessage(socket, message);
      } catch (error) {
        console.error('WebSocket message error:', error);
        socket.send(JSON.stringify({
          type: 'error',
          message: 'Failed to process message',
        }));
      }
    });

    socket.on('close', () => {
      clients.delete(socket.id);
    });

    socket.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(socket.id);
    });
  });

  return wss;
}

async function handleMessage(socket: AuthenticatedSocket, message: Record<string, unknown>) {
  switch (message.type) {
    case 'join_conversation':
      await handleJoinConversation(socket, message.conversationId as string);
      break;

    case 'send_message':
      await handleSendMessage(socket, message.content as string);
      break;

    case 'typing':
      broadcastToConversation(socket.conversationId, {
        type: 'typing',
        userId: socket.userId,
      }, socket.id);
      break;

    default:
      socket.send(JSON.stringify({
        type: 'error',
        message: 'Unknown message type',
      }));
  }
}

async function handleJoinConversation(socket: AuthenticatedSocket, conversationId: string) {
  if (!conversationId) {
    socket.send(JSON.stringify({ type: 'error', message: 'Missing conversationId' }));
    return;
  }

  // Verify user has access to this conversation
  const conversation = await queryOne<{ id: string }>(
    `SELECT id FROM conversations
     WHERE id = $1 AND tenant_id = $2 AND user_id = $3`,
    [conversationId, socket.tenantId, socket.userId]
  );

  if (!conversation) {
    socket.send(JSON.stringify({ type: 'error', message: 'Conversation not found' }));
    return;
  }

  socket.conversationId = conversationId;
  socket.send(JSON.stringify({
    type: 'joined',
    conversationId,
  }));
}

async function handleSendMessage(socket: AuthenticatedSocket, content: string) {
  if (!socket.conversationId) {
    socket.send(JSON.stringify({ type: 'error', message: 'Not in a conversation' }));
    return;
  }

  if (!content || content.trim().length === 0) {
    socket.send(JSON.stringify({ type: 'error', message: 'Empty message' }));
    return;
  }

  // Store user message
  const userMessageId = uuidv4();
  await query(
    `INSERT INTO messages (id, conversation_id, role, content)
     VALUES ($1, $2, 'user', $3)`,
    [userMessageId, socket.conversationId, content]
  );

  socket.send(JSON.stringify({
    type: 'message_sent',
    id: userMessageId,
  }));

  // Get conversation history
  const history = await query<{ role: string; content: string }>(
    `SELECT role, content FROM messages
     WHERE conversation_id = $1
     ORDER BY created_at ASC`,
    [socket.conversationId]
  );

  // Stream response from agent
  const assistantMessageId = uuidv4();
  let fullContent = '';

  socket.send(JSON.stringify({
    type: 'assistant_start',
    id: assistantMessageId,
  }));

  for await (const chunk of streamFromAgent({
    tenantId: socket.tenantId!,
    userId: socket.userId!,
    conversationId: socket.conversationId,
    message: content,
    history,
  })) {
    fullContent += chunk;
    socket.send(JSON.stringify({
      type: 'assistant_chunk',
      id: assistantMessageId,
      chunk,
    }));
  }

  // Store assistant message
  await query(
    `INSERT INTO messages (id, conversation_id, role, content)
     VALUES ($1, $2, 'assistant', $3)`,
    [assistantMessageId, socket.conversationId, fullContent]
  );

  socket.send(JSON.stringify({
    type: 'assistant_end',
    id: assistantMessageId,
    content: fullContent,
  }));
}

function broadcastToConversation(
  conversationId: string | undefined,
  message: Record<string, unknown>,
  excludeSocketId?: string
) {
  if (!conversationId) return;

  clients.forEach((client) => {
    if (
      client.conversationId === conversationId &&
      client.id !== excludeSocketId &&
      client.readyState === WebSocket.OPEN
    ) {
      client.send(JSON.stringify(message));
    }
  });
}
