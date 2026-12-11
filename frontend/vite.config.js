import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { robotsTxt } from './src/utils/robots.js';

const DEFAULT_API_URL = 'http://localhost:4000/api';

// Serves /robots.txt in development and writes it into the production build. It is built
// from VITE_API_URL and VITE_SITE_URL because its Sitemap line needs an absolute URL.
function robotsTxtPlugin(env) {
  const body = robotsTxt({ apiUrl: env.VITE_API_URL || DEFAULT_API_URL, siteUrl: env.VITE_SITE_URL });
  return {
    name: 'gather-robots-txt',
    configureServer(server) {
      server.middlewares.use('/robots.txt', (req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(body);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: body });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), robotsTxtPlugin(loadEnv(mode, process.cwd()))],
  server: {
    port: 5173,
    // Fail instead of silently switching ports, because the API's CORS origin expects 5173.
    strictPort: true,
  },
}));
