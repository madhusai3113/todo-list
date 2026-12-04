import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    strictPort: true,
    // The browser only ever talks to localhost:3000. Requests to /api are
    // forwarded to the Express server, so no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  test: {
    environment: 'jsdom',
  },
});
