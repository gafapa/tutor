import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { interfaceCopy } from './scripts/interface-copy.mjs';

export default defineConfig({
  base: './', plugins: [{ name: 'tutor-interface-languages', enforce: 'pre', transform(source, id) { if (!id.replaceAll('\\', '/').includes('/src/') || !id.endsWith('.tsx')) return; return { code: interfaceCopy(source, id).code, map: null }; } }, react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  build: { outDir: 'dist' }
});
