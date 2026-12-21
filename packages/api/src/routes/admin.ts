import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, requireAdmin } from '../identity/middleware.js';
import { query, queryOne } from '../db/pool.js';
import { ValidationError, NotFoundError } from '../middleware/errorHandler.js';

export const adminRouter = Router();

// All admin routes require authentication and admin role
adminRouter.use(authenticate);
adminRouter.use(requireAdmin);

// Get tenant settings
adminRouter.get('/tenants/:id', async (req, res, next) => {
  try {
    // Admin can only access their own tenant
    if (req.params.id !== req.tenantId) {
      return next(new NotFoundError('Tenant not found'));
    }

    const tenant = await queryOne(
      `SELECT id, name, settings, widget_config, created_at, updated_at
       FROM tenants WHERE id = $1`,
      [req.tenantId]
    );

    if (!tenant) {
      return next(new NotFoundError('Tenant not found'));
    }

    res.json(tenant);
  } catch (error) {
    next(error);
  }
});

// Get conversation metrics (no content for privacy/compliance)
adminRouter.get('/conversations/metrics', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days as string) || 30;

    // Conversation volume by day
    const volumeByDay = await query(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM conversations
       WHERE tenant_id = $1 AND created_at > NOW() - INTERVAL '${days} days'
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [req.tenantId]
    );

    // Status breakdown
    const statusBreakdown = await query(
      `SELECT status, COUNT(*) as count
       FROM conversations
       WHERE tenant_id = $1 AND created_at > NOW() - INTERVAL '${days} days'
       GROUP BY status`,
      [req.tenantId]
    );

    // Average messages per conversation
    const avgMessages = await queryOne<{ avg: string }>(
      `SELECT AVG(msg_count)::numeric(10,2) as avg
       FROM (
         SELECT c.id, COUNT(m.id) as msg_count
         FROM conversations c
         LEFT JOIN messages m ON m.conversation_id = c.id
         WHERE c.tenant_id = $1 AND c.created_at > NOW() - INTERVAL '${days} days'
         GROUP BY c.id
       ) sub`,
      [req.tenantId]
    );

    // Handoff rate
    const handoffRate = await queryOne<{ total: string; handoffs: string }>(
      `SELECT
         COUNT(*) as total,
         COUNT(*) FILTER (WHERE status = 'handoff') as handoffs
       FROM conversations
       WHERE tenant_id = $1 AND created_at > NOW() - INTERVAL '${days} days'`,
      [req.tenantId]
    );

    const total = parseInt(handoffRate?.total || '0');
    const handoffs = parseInt(handoffRate?.handoffs || '0');

    res.json({
      period: { days },
      volumeByDay,
      statusBreakdown,
      averageMessagesPerConversation: parseFloat(avgMessages?.avg || '0'),
      handoffRate: total > 0 ? (handoffs / total * 100).toFixed(2) : 0,
    });
  } catch (error) {
    next(error);
  }
});

// Dashboard analytics
adminRouter.get('/analytics', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days as string) || 7;

    // Get conversation counts
    const conversationStats = await queryOne<{
      total: string;
      active: string;
      handoff: string;
    }>(
      `SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'handoff') as handoff
       FROM conversations
       WHERE tenant_id = $1 AND created_at > NOW() - INTERVAL '${days} days'`,
      [req.tenantId]
    );

    // Get message counts
    const messageStats = await queryOne<{
      total: string;
      user_messages: string;
      assistant_messages: string;
    }>(
      `SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE role = 'user') as user_messages,
        COUNT(*) FILTER (WHERE role = 'assistant') as assistant_messages
       FROM messages m
       JOIN conversations c ON m.conversation_id = c.id
       WHERE c.tenant_id = $1 AND m.created_at > NOW() - INTERVAL '${days} days'`,
      [req.tenantId]
    );

    // Get tool usage
    const toolUsage = await query(
      `SELECT tool_name, COUNT(*) as count
       FROM tool_calls
       WHERE tenant_id = $1 AND created_at > NOW() - INTERVAL '${days} days'
       GROUP BY tool_name
       ORDER BY count DESC
       LIMIT 10`,
      [req.tenantId]
    );

    res.json({
      conversations: {
        total: parseInt(conversationStats?.total || '0'),
        active: parseInt(conversationStats?.active || '0'),
        handoff: parseInt(conversationStats?.handoff || '0'),
      },
      messages: {
        total: parseInt(messageStats?.total || '0'),
        user: parseInt(messageStats?.user_messages || '0'),
        assistant: parseInt(messageStats?.assistant_messages || '0'),
      },
      toolUsage,
      period: { days },
    });
  } catch (error) {
    next(error);
  }
});

// Configure connector
const ConnectorSchema = z.object({
  type: z.enum(['stripe', 'shopify', 'postgres', 'custom']),
  name: z.string().min(1),
  config: z.record(z.unknown()),
  enabled: z.boolean().default(true),
});

adminRouter.post('/connectors', async (req, res, next) => {
  try {
    const body = ConnectorSchema.parse(req.body);

    const id = uuidv4();
    const connector = await queryOne(
      `INSERT INTO connectors (id, tenant_id, type, name, config, enabled)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, type, name, enabled, created_at`,
      [id, req.tenantId, body.type, body.name, body.config, body.enabled]
    );

    res.status(201).json(connector);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(new ValidationError(error.message));
    }
    next(error);
  }
});

adminRouter.get('/connectors', async (req, res, next) => {
  try {
    const connectors = await query(
      `SELECT id, type, name, enabled, created_at, updated_at
       FROM connectors
       WHERE tenant_id = $1
       ORDER BY created_at DESC`,
      [req.tenantId]
    );

    res.json(connectors);
  } catch (error) {
    next(error);
  }
});

// Audit log
adminRouter.get('/audit-log', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
    const offset = parseInt(req.query.offset as string) || 0;

    const logs = await query(
      `SELECT id, action, actor_id, resource_type, resource_id, details, created_at
       FROM audit_log
       WHERE tenant_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.tenantId, limit, offset]
    );

    res.json(logs);
  } catch (error) {
    next(error);
  }
});
