import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {config} from './src/config';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      // Minime API has no CORS headers, so forward it same-origin (production does this in vercel.json).
      proxy: {
        [config.minime.proxyPath]: {
          target: new URL(config.minime.upstream).origin,
          changeOrigin: true,
          rewrite: (p) => p.replace(config.minime.proxyPath, new URL(config.minime.upstream).pathname),
        },
      },
    },
  };
});
