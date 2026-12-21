import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminShell } from './Shell';
import { Tenants } from './pages/Tenants';
import { Security } from './pages/Security';
import { ModelsBilling } from './pages/ModelsBilling';
import { Catalog } from './pages/Catalog';

// Prairiestack Platform Super-Admin Console: admin.oqadal.com (served at /admin/ in dev).
export function AdminApp() {
  return (
    <Routes>
      <Route element={<AdminShell />}>
        <Route path="tenants" element={<Tenants />} />
        <Route path="security" element={<Security />} />
        <Route path="models-billing" element={<ModelsBilling />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="*" element={<Navigate to="/tenants" replace />} />
      </Route>
    </Routes>
  );
}
