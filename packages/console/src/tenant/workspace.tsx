import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useParams } from 'react-router-dom';
import { tenantApi } from '../api/tenant';
import type { Env, Role, Workspace } from '../data/tenant-types';

export interface DraftChange { id: string; area: string; label: string }
export interface Version { v: number; date: string; by: string; summary: string }

type Permission = 'edit' | 'publish' | 'keys' | 'billing' | 'team';
const permissions: Record<Role, Permission[]> = {
  Owner: ['edit', 'publish', 'keys', 'billing', 'team'],
  Admin: ['edit'],
  'Analyst / Reviewer': [],
};

interface WorkspaceCtx {
  slug: string;
  workspace?: Workspace;
  workspaces: Workspace[];
  env: Env;
  setEnv: (e: Env) => void;
  role: Role;
  setRole: (r: Role) => void;
  can: (p: Permission) => boolean;
  draft: DraftChange[];
  addChange: (area: string, label: string) => void;
  discardDraft: () => void;
  liveVersion: number;
  versions: Version[];
  publish: (version: number) => void;
  rollback: (v: number) => void;
  quarantined: Set<string>;
  toggleQuarantine: (id: string) => void;
  testAgentOpen: boolean;
  setTestAgentOpen: (v: boolean) => void;
}

const Ctx = createContext<WorkspaceCtx | null>(null);

const initialVersions: Version[] = [
  { v: 7, date: '2026-12-16 14:02', by: 'Amara Okafor', summary: 'Added “Set spending alert” action (low risk)' },
  { v: 6, date: '2026-12-09 10:47', by: 'Luc Tremblay', summary: 'Masked shipping_address; new Returns Policy' },
  { v: 5, date: '2026-11-30 16:15', by: 'Amara Okafor', summary: 'Switched to E-Commerce rule pack v2' },
];

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { slug = 'acme-shop' } = useParams();
  const { data: workspaces = [] } = useSWR('workspaces', tenantApi.workspaces);
  const workspace = workspaces.find((w) => w.slug === slug);

  const [env, setEnv] = useState<Env>('sandbox');
  const [role, setRole] = useState<Role>('Owner');
  const [draft, setDraft] = useState<DraftChange[]>([
    { id: 'seed-1', area: 'Semantic layer', label: 'Renamed loyalty_members.tier → “Loyalty Tier”' },
    { id: 'seed-2', area: 'Policies', label: 'Added “Price matching” to deny list' },
  ]);
  const [versions, setVersions] = useState<Version[]>(initialVersions);
  const [liveVersion, setLiveVersion] = useState(7);
  const [quarantined, setQuarantined] = useState<Set<string>>(new Set());
  const [testAgentOpen, setTestAgentOpen] = useState(false);

  const addChange = useCallback((area: string, label: string) => {
    setDraft((d) => (d.some((c) => c.area === area && c.label === label) ? d : [...d, { id: `${Date.now()}-${d.length}`, area, label }]));
  }, []);

  const value = useMemo<WorkspaceCtx>(() => ({
    slug, workspace, workspaces, env, setEnv, role, setRole,
    can: (p) => permissions[role].includes(p),
    draft, addChange, discardDraft: () => setDraft([]),
    liveVersion, versions,
    publish: (v) => {
      setVersions((vs) => [{ v, date: new Date().toISOString().slice(0, 16).replace('T', ' '), by: 'You', summary: draft.map((c) => c.label).join('; ') || 'No changes' }, ...vs]);
      setLiveVersion(v);
      setDraft([]);
    },
    rollback: (v) => setLiveVersion(v),
    quarantined,
    toggleQuarantine: (id) => setQuarantined((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    }),
    testAgentOpen, setTestAgentOpen,
  }), [slug, workspace, workspaces, env, role, draft, addChange, liveVersion, versions, quarantined, testAgentOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return v;
}
