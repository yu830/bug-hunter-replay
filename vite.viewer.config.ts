import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

const configDirectory = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist/report-viewer',
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(configDirectory, 'viewer/index.html')
    }
  }
});
