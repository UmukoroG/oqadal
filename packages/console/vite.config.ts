import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Two separate apps share one design system:
//   /            -> Tenant Workspace Console   (index.html)
//   /admin/      -> Prairiestack Super-Admin  (admin/index.html)
// They build to separate bundles so internal tooling never ships to tenants.
// In production they are deployed to app.oqadal.com and admin.oqadal.com.
function adminSpaFallback(): Plugin {
  return {
    name: 'oqadal-admin-spa-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? '';
        if (/^\/admin(\/|$)/.test(url) && !/\.[a-z0-9]+(\?|$)/i.test(url.split('?')[0])) {
          req.url = '/admin/index.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), adminSpaFallback()],
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        tenant: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
      },
    },
  },
});
