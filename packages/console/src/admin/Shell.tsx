import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, IconName } from '../ui/icons';

// Navigation per spec §4
const nav: { path: string; label: string; icon: IconName }[] = [
  { path: 'tenants', label: 'Tenant Directory', icon: 'building' },
  { path: 'security', label: 'Security & Isolation Monitor', icon: 'radar' },
  { path: 'models-billing', label: 'Unit Economics', icon: 'cpu' },
  { path: 'onboarding', label: 'Enterprise Onboarding Queue', icon: 'users' },
  { path: 'catalog', label: 'Connector & Rule Library', icon: 'library' },
];

export function AdminShell() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const current = nav.find((n) => pathname.startsWith(`/${n.path}`));
  return (
    <div className="theme-admin" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="internal-bar" role="note">Oqadal internal · Every action here is written to the immutable staff access ledger</div>
      <div className={`app ${collapsed ? 'collapsed' : ''}`} style={{ flex: 1 }}>
        <aside className="sidebar" aria-label="Super-admin navigation" style={{ top: 0 }}>
          <div className="sidebar__top">
            <div className="brandmark">
              <img src="/oqadal.png" alt="Oqadal" width={24} height={24} style={{ borderRadius: 6 }} />
              <span className="hide-collapsed">Oqadal <span className="internal-tag">Admin</span></span>
              <button className="btn btn--ghost btn--icon btn--sm collapse-btn hide-collapsed" style={{ color: '#A8A29E' }} onClick={() => setCollapsed(true)} aria-label="Collapse sidebar"><Icon name="sidebar" size={15} /></button>
            </div>
            {collapsed && <button className="btn btn--ghost btn--icon btn--sm" style={{ color: '#A8A29E' }} onClick={() => setCollapsed(false)} aria-label="Expand sidebar"><Icon name="chevronRight" size={15} /></button>}
          </div>
          <nav className="sidebar__nav">
            <div className="nav-group">
              <div className="nav-group__label hide-collapsed">Platform</div>
              {nav.map((n) => (
                <NavLink key={n.path} to={`/${n.path}`} className="nav-link" title={collapsed ? n.label : undefined}>
                  <Icon name={n.icon} size={17} /><span className="hide-collapsed">{n.label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
          <div className="sidebar__bottom">
            <div className="profile">
              <span className="profile__avatar">MC</span>
              <div className="hide-collapsed">
                <div className="profile__name">M. Chen</div>
                <div className="subtle" style={{ fontSize: 11.5 }}>Platform operator · SSO + MFA</div>
              </div>
            </div>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <nav className="crumbs" aria-label="Breadcrumb">
              <span>admin.oqadal.com</span><span className="sep">/</span>
              <span className="current" aria-current="page">{current?.label ?? 'Tenants'}</span>
            </nav>
            <div className="topbar__actions">
              <span className="badge badge--outline"><Icon name="globe" size={12} /> ca-central-1 · us-east-1</span>
            </div>
          </header>
          <main className="content"><Outlet /></main>
        </div>
      </div>
    </div>
  );
}
