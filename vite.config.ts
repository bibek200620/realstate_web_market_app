import { defineConfig } from 'vite';

export default defineConfig({
  root: 'client',
  publicDir: '../public',
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  build: { outDir: '../dist', emptyOutDir: true },
});
