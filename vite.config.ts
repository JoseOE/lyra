import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Spotify solo acepta redirect URIs http en direcciones loopback (127.0.0.1), no "localhost".
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
  build: {
    chunkSizeWarningLimit: 900,
  },
});
