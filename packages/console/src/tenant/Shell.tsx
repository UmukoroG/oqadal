import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon, IconName, Logo } from '../ui/icons';
import { Meter } from '../ui/kit';
import { useWorkspace } from './workspace';
import { TestAgentDrawer } from './TestAgentDrawer';
import { PublishModal } from './PublishModal';
import type { Role } from '../data/tenant-types';

export const sections: { group: string; items: { path: string; label: string; icon: IconName }[] }[] = [
  { group: 'Monitor', items: [
    { path: 'overview', label: 'Overview', icon: 'overview' },
    { path: 'conversations', label: 'Conversations', icon: 'chat' },
    { path: 'evaluations', label: 'Evaluations', icon: 'flask' },
  ] },
  { group: 'Configure', items: [
    { path: 'connections', label: 'Data connections', icon: 'plug' },
    { path: 'semantic-layer', label: 'Semantic layer', icon: 'layers' },
    { path: 'policies', label: 'Guardrails & handoff', icon: 'shield' },
  ] },
  { group: 'Deploy', items: [
    { path: 'deploy', label: 'Widget studio', icon: 'palette' },
  ] },
  { group: 'Workspace', items: [
    { path: 'settings', label: 'Team & billing', icon: 'settings' },
  ] },
];
const labelFor = (path: string) => sections.flatMap((s) => s.items).find((i) => i.path === path)?.label ?? path;

// Lets a page add a final breadcrumb (e.g. Connections > Stripe).
const CrumbCtx = createContext<(c: string | null) => void>(() => undefined);
export function useCrumb(c: string | null) {
  const set = useContext(CrumbCtx);
  useEffect(() => { set(c); return () => set(null); }, [c, set]);
}

function WorkspaceSwitcher() {
  const { workspace, workspaces, env, setEnv } = useWorkspace();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const initials = (n = '') => n.split(' ').map((p) => p[0]).join('').slice(0, 2);
  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="ws-switch" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" title={workspace?.name}>
        <span className="ws-avatar">{initials(workspace?.name)}</span>
        <span className="hide-collapsed" style={{ minWidth: 0, flex: 1 }}>
          <span className="ws-name" style={{ display: 'block' }}>{workspace?.name ?? '…'}</span>
          <span className="ws-meta">{workspace?.plan} · {workspace?.region}</span>
        </span>
        <span className="hide-collapsed"><Icon name="chevronDown" size={14} /></span>
      </button>
      <div className="hide-collapsed" style={{ marginTop: 8, display: 'flex', gap: 6 }}>
        <button
          className={`env-pill env-pill--${env}`}
          onClick={() => setEnv(env === 'sandbox' ? 'production' : 'sandbox')}
          title="Switch environment"
        >
          {env === 'sandbox' ? 'Sandbox' : 'Production'}
        </button>
      </div>
      {open && (
        <div className="ws-menu" role="menu">
          {workspaces.map((w) => (
            <button key={w.slug} role="menuitem" onClick={() => { setOpen(false); navigate(`/w/${w.slug}/overview`); }}>
              <span className="ws-avatar">{initials(w.name)}</span>
              <span style={{ flex: 1 }}><span className="ws-name" style={{ display: 'block' }}>{w.name}</span><span className="ws-meta">{w.plan} · {w.region}</span></span>
              {w.slug === workspace?.slug && <Icon name="check" size={14} />}
            </button>
          ))}
          <hr />
          <button role="menuitem" disabled title="Workspaces are provisioned by the Oqadal team"><Icon name="plus" size={14} /> New workspace</button>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { role, setRole } = useWorkspace();
  return (
    <div className="profile">
      <span className="profile__avatar">AO</span>
      <div className="hide-collapsed" style={{ minWidth: 0, flex: 1 }}>
        <div className="profile__name">Amara Okafor</div>
        <select
          className="subtle"
          aria-label="Preview the console as a role"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          style={{ border: 0, background: 'none', padding: 0, fontSize: 11.5, cursor: 'pointer' }}
        >
          <option>Owner</option>
          <option>Admin</option>
          <option>Analyst / Reviewer</option>
        </select>
      </div>
    </div>
  );
}

export function Shell() {
  const { slug, workspace, draft, setTestAgentOpen, testAgentOpen, env } = useWorkspace();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('oq.sidebar') === 'collapsed');
  const [publishOpen, setPublishOpen] = useState(false);
  const [extraCrumb, setExtraCrumb] = useState<string | null>(null);
  const location = useLocation();
  const section = location.pathname.split('/')[3] ?? 'overview';

  useEffect(() => { localStorage.setItem('oq.sidebar', collapsed ? 'collapsed' : 'expanded'); }, [collapsed]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTestAgentOpen(true);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [setTestAgentOpen]);

  return (
    <CrumbCtx.Provider value={setExtraCrumb}>
      <div className={`app ${collapsed ? 'collapsed' : ''}`}>
        <aside className="sidebar" aria-label="Workspace navigation">
          <div className="sidebar__top">
            <div className="brandmark">
              <Logo size={24} />
              <span className="hide-collapsed">Oqadal</span>
              <button className="btn btn--ghost btn--icon btn--sm collapse-btn hide-collapsed" onClick={() => setCollapsed(true)} aria-label="Collapse sidebar">
                <Icon name="sidebar" size={15} />
              </button>
            </div>
            {collapsed && (
              <button className="btn btn--ghost btn--icon btn--sm" onClick={() => setCollapsed(false)} aria-label="Expand sidebar">
                <Icon name="chevronRight" size={15} />
              </button>
            )}
            <WorkspaceSwitcher />
          </div>

          <nav className="sidebar__nav">
            {sections.map((g) => (
              <div className="nav-group" key={g.group}>
                <div className="nav-group__label hide-collapsed">{g.group}</div>
                {g.items.map((it) => (
                  <NavLink key={it.path} to={`/w/${slug}/${it.path}`} className="nav-link" title={collapsed ? it.label : undefined}>
                    <Icon name={it.icon} size={17} />
                    <span className="hide-collapsed">{it.label}</span>
                    {it.path === 'conversations' && <span className="count hide-collapsed" title="Flagged conversations">1</span>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="sidebar__bottom">
            {workspace && (
              <div className="hide-collapsed">
                <Meter label="Active end users" used={workspace.mau.used} limit={workspace.mau.limit} />
                <Meter label="Resolved conversations" used={workspace.resolved.used} limit={workspace.resolved.limit} />
              </div>
            )}
            <ProfileMenu />
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to={`/w/${slug}/overview`}>{workspace?.name ?? 'Workspace'}</Link>
              <span className="sep">/</span>
              {extraCrumb ? (
                <>
                  <Link to={`/w/${slug}/${section}`}>{labelFor(section)}</Link>
                  <span className="sep">/</span>
                  <span className="current" aria-current="page">{extraCrumb}</span>
                </>
              ) : (
                <span className="current" aria-current="page">{labelFor(section)}</span>
              )}
            </nav>
            <div className="topbar__actions">
              {env === 'production' && <span className="badge badge--brand">Viewing production</span>}
              <button className="btn" onClick={() => setTestAgentOpen(true)}>
                <Icon name="play" size={13} /> Test agent <span className="kbd">⌘K</span>
              </button>
              <button className="btn btn--primary" onClick={() => setPublishOpen(true)}>
                Publish changes
                {draft.length > 0 && <span className="diff-count" aria-label={`${draft.length} draft changes`}>{draft.length}</span>}
              </button>
            </div>
          </header>
          <main className="content">
            <Outlet />
          </main>
        </div>
      </div>
      {testAgentOpen && <TestAgentDrawer onClose={() => setTestAgentOpen(false)} />}
      {publishOpen && <PublishModal onClose={() => setPublishOpen(false)} />}
    </CrumbCtx.Provider>
  );
}
