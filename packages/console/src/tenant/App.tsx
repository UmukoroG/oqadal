import { Navigate, Route, Routes } from 'react-router-dom';
import { WorkspaceProvider } from './workspace';
import { Shell } from './Shell';
import { Overview } from './pages/Overview';
import { Connections } from './pages/Connections';
import { SemanticLayer } from './pages/SemanticLayer';
import { Policies } from './pages/Policies';
import { Deploy } from './pages/Deploy';
import { Conversations } from './pages/Conversations';
import { Evaluations } from './pages/Evaluations';
import { Settings } from './pages/Settings';

// Tenant Workspace Console: app.oqadal.com/w/[workspaceSlug]/...
export function TenantApp() {
  return (
    <Routes>
      <Route path="/w/:slug" element={<WorkspaceProvider><Shell /></WorkspaceProvider>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="connections" element={<Connections />} />
        <Route path="connections/:id" element={<Connections />} />
        <Route path="semantic-layer" element={<SemanticLayer />} />
        <Route path="policies" element={<Policies />} />
        <Route path="deploy" element={<Deploy />} />
        <Route path="conversations" element={<Conversations />} />
        <Route path="conversations/:id" element={<Conversations />} />
        <Route path="evaluations" element={<Evaluations />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="overview" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/w/acme-shop/overview" replace />} />
    </Routes>
  );
}
