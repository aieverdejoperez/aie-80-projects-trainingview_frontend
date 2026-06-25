import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// host: true + strictPort: true requerido por Tauri dev server.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 3200,
    strictPort: true,
    host: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: 'chrome120',
    minify: !process.env['TAURI_DEBUG'] ? 'esbuild' : false,
    sourcemap: !!process.env['TAURI_DEBUG'],
  },
});
