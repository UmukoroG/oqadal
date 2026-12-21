import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { authenticate, requireTenant } from '../identity/middleware.js';
import { query, queryOne, transaction } from '../db/pool.js';
import { ValidationError, NotFoundError } from '../middleware/errorHandler.js';
import { sendToAgent } from '../services/agent.js';

export const conversationsRouter = Router();

// All routes require authentication
conversationsRouter.use(authenticate);
conversationsRouter.use(requireTenant);

const CreateConversationSchema = z.object({
  metadata: z.record(z.unknown()).optional(),
});

const SendMessageSchema = z.object({
  content: z.string().min(1).max(10000),
});

// Create a new conversation
conversationsRouter.post('/', async (req, res, next) => {
  try {
    const body = CreateConversationSchema.parse(req.body);

    const id = uuidv4();
    const conversation = await queryOne(
      `INSERT INTO conversations (id, tenant_id, user_id, metadata, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING id, tenant_id, user_id, metadata, status, created_at`,
      [id, req.tenantId, req.userId, body.metadata || {}]
    );

    res.status(201).json(conversation);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new ValidationError(error.message));
    }
    next(error);
  }
});

// Get conversation with messages
conversationsRouter.get('/:id', async (req, res, next) => {
  try {
    const conversation = await queryOne(
      `SELECT id, tenant_id, user_id, metadata, status, created_at, updated_at
       FROM conversations
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3`,
      [req.params.id, req.tenantId, req.userId]
    );

    if (!conversation) {
      return next(new NotFoundError('Conversation not found'));
    }

    const messages = await query(
      `SELECT id, role, content, citations, tool_calls, created_at
       FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [req.params.id]
    );

    res.json({ ...conversation, messages });
  } catch (error) {
    next(error);
  }
});

// Send a message
conversationsRouter.post('/:id/messages', async (req, res, next) => {
  try {
    const body = SendMessageSchema.parse(req.body);

    // Verify conversation exists and belongs to user
    const conversation = await queryOne<{ id: string; status: string }>(
      `SELECT id, status FROM conversations
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3`,
      [req.params.id, req.tenantId, req.userId]
    );

    if (!conversation) {
      return next(new NotFoundError('Conversation not found'));
    }

    if (conversation.status !== 'active') {
      return next(new ValidationError('Conversation is not active'));
    }

    // Create user message
    const userMessageId = uuidv4();
    await query(
      `INSERT INTO messages (id, conversation_id, role, content)
       VALUES ($1, $2, 'user', $3)`,
      [userMessageId, req.params.id, body.content]
    );

    // Get conversation history for context
    const history = await query<{ role: string; content: string }>(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [req.params.id]
    );

    // Send to agent and get response
    const agentResponse = await sendToAgent({
      tenantId: req.tenantId!,
      userId: req.userId!,
      conversationId: req.params.id,
      message: body.content,
      history,
    });

    // Store assistant response
    const assistantMessageId = uuidv4();
    await query(
      `INSERT INTO messages (id, conversation_id, role, content, citations, tool_calls)
       VALUES ($1, $2, 'assistant', $3, $4, $5)`,
      [
        assistantMessageId,
        req.params.id,
        agentResponse.content,
        JSON.stringify(agentResponse.citations || []),
        JSON.stringify(agentResponse.toolCalls || []),
      ]
    );

    // Log tool calls to audit
    if (agentResponse.toolCalls?.length) {
      for (const toolCall of agentResponse.toolCalls) {
        await query(
          `INSERT INTO tool_calls (id, conversation_id, message_id, tool_name, input, output, tenant_id, user_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            uuidv4(),
            req.params.id,
            assistantMessageId,
            toolCall.name,
            JSON.stringify(toolCall.input),
            JSON.stringify(toolCall.output),
            req.tenantId,
            req.userId,
          ]
        );
      }
    }

    res.json({
      id: assistantMessageId,
      role: 'assistant',
      content: agentResponse.content,
      citations: agentResponse.citations,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new ValidationError(error.message));
    }
    next(error);
  }
});

// Trigger human handoff
conversationsRouter.post('/:id/handoff', async (req, res, next) => {
  try {
    const conversation = await queryOne<{ id: string }>(
      `SELECT id FROM conversations
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3`,
      [req.params.id, req.tenantId, req.userId]
    );

    if (!conversation) {
      return next(new NotFoundError('Conversation not found'));
    }

    await query(
      `UPDATE conversations SET status = 'handoff', updated_at = NOW()
       WHERE id = $1`,
      [req.params.id]
    );

    // Log handoff message
    await query(
      `INSERT INTO messages (id, conversation_id, role, content)
       VALUES ($1, $2, 'system', 'Conversation handed off to human support')`,
      [uuidv4(), req.params.id]
    );

    res.json({ success: true, message: 'Handoff initiated' });
  } catch (error) {
    next(error);
  }
});
