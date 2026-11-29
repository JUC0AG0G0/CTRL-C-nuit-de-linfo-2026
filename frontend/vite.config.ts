import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Date de la dernière mise en ligne (définie par la CI au déploiement, sinon date du lancement)
  define: {
    __BUILD_DATE__: JSON.stringify(process.env.BUILD_DATE || new Date().toISOString()),
  },
  server: {
    host: true,
    port: 5173,
    // Nécessaire pour le hot reload dans Docker (Windows / macOS)
    watch: { usePolling: true },
    // En dev, /api est redirigé vers le backend (même chemin qu'en prod avec nginx)
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
