import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';
import type { Plugin } from 'vite';

/**
 * Build para a HostGator (`vite build --mode hostgator`): exige VITE_API_URL, porque lá não há
 * proxy para /api, e gera o .htaccess com a origem da API liberada na CSP.
 */
function hostgator(apiUrl: string | undefined): Plugin {
  return {
    name: 'viva-hostgator',
    apply: 'build',
    buildStart() {
      if (!apiUrl || !/^https:\/\//.test(apiUrl)) {
        this.error('Defina VITE_API_URL com https:// em .env.hostgator.local (veja .env.hostgator.example).');
      }
    },
    generateBundle() {
      const origin = new URL(apiUrl!).origin;
      const template = fs.readFileSync(path.resolve(__dirname, 'deploy/hostgator/htaccess.template'), 'utf8');
      this.emitFile({ type: 'asset', fileName: '.htaccess', source: template.replaceAll('__API_ORIGIN__', origin) });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Em desenvolvimento, /api é repassado ao backend: mesma origem, sem CORS,
  // e o cookie de refresh (Path=/api/v1/auth, SameSite=Strict) funciona direto.
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8080';
  return {
    base: './',
    plugins: [react(), tailwindcss(), ...(mode === 'hostgator' ? [hostgator(env.VITE_API_URL)] : [])],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    server: {
      port: 5173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: false },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: false },
      },
    },
  };
});
