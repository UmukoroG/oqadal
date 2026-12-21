export type Env = 'sandbox' | 'production';
export type Role = 'Owner' | 'Admin' | 'Analyst / Reviewer';
export type RiskTier = 'read' | 'low' | 'medium' | 'high';
export type Visibility = 'visible' | 'masked' | 'blocked';
export type ConvStatus = 'Resolved' | 'Escalated' | 'Action Confirmed' | 'Flagged';

export interface Workspace {
  slug: string;
  name: string;
  region: 'ca-central-1' | 'us-east-1';
  plan: 'Developer' | 'Starter' | 'Growth' | 'Enterprise';
  liveVersion: number;
  mau: { used: number; limit: number };
  resolved: { used: number; limit: number };
}

export interface AnalyticsSummary {
  resolutionRate: number; resolutionDelta: number;
  resolvedConversations: number; costPerContact: number; costDelta: number;
  accuracy: number; accuracyDelta: number;
  medianFirstAnswerMs: number; latencyDelta: number;
  latency: { label: string; value: number }[];
  daily: { date: string; resolved: number; handedOff: number }[];
  clusters: { id: string; topic: string; count: number; sample: string; fix: string; fixType: 'connect' | 'upload' | 'policy' }[];
}

export interface Connection {
  id: string;
  kind: 'stripe' | 'shopify' | 'postgres' | 'openapi' | 'documents' | 'mcp';
  name: string;
  health: 'healthy' | 'degraded' | 'error';
  lastSync: string;
  permission: 'Read-Only' | 'Read + Low Write' | 'Read + Low/Med Write';
  identity: string;
  records: string;
  mode: 'Real-time pass-through' | 'Scheduled sync';
  note?: string;
}

export interface SemanticField { column: string; type: string; label: string; visibility: Visibility; userKey?: boolean }
export interface SemanticTable { name: string; source: string; rows: string; description: string; fields: SemanticField[] }
export interface Metric { name: string; sql: string; table: string }
export interface Doc { id: string; title: string; type: string; scope: 'global' | 'per-user'; pages: number; updated: string; status: 'indexed' | 'indexing' | 'failed'; mappedBy?: string }
export interface ActionTool { id: string; name: string; endpoint: string; source: string; tier: RiskTier; description: string }

export interface Policies {
  pack: string;
  allow: string[];
  deny: string[];
  triggers: { id: string; label: string; detail: string; enabled: boolean }[];
  confidence: number;
  helpdesk: { name: string; connected: boolean }[];
}

export interface WidgetConfig {
  primary: string; name: string; welcome: string; prompts: string[];
  locales: string[]; channels: { web: boolean; sdk: boolean; sms: boolean };
  logo?: string;
}
export interface SigningKey { kid: string; created: string; status: 'active' | 'rotating' | 'revoked'; fingerprint: string }

export interface TraceStep {
  kind: 'identity' | 'plan' | 'compute' | 'citations' | 'guardrail' | 'action' | 'handoff';
  title: string; ms: number; status: 'ok' | 'warn' | 'fail';
  detail: string; code?: string; kv?: [string, string][];
}
export interface Conversation {
  id: string; userId: string; status: ConvStatus; started: string; latencyMs: number;
  firstQuestion: string; turns: { role: 'user' | 'bot'; text: string; cites?: string[]; confirm?: string[] }[];
  trace: TraceStep[];
}

export interface EvalCase {
  id: string; userId: string; question: string; expectedOutput: string; expectedTool: string; citation: string;
  lastResult: 'pass' | 'fail' | 'not-run'; source: 'manual' | 'promoted';
}

export interface TeamMember { id: string; name: string; email: string; role: Role; lastActive: string; sso: boolean }
export interface Billing { plan: Workspace['plan']; mau: number; mauLimit: number; resolved: number; usageFee: number; periodEnd: string; invoices: { id: string; date: string; amount: number; status: 'Paid' | 'Due' }[] }
