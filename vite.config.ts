import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build`               -> dist/          (viac súborov, na web)
// `vite build --mode single` -> dist-single/   (jeden HTML súbor na dvojklik)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile({ removeViteModuleLoader: true })] : [],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', target: 'es2022', chunkSizeWarningLimit: 20000, assetsInlineLimit: mode === 'single' ? 1e9 : 0 },
  server: { port: 5188, strictPort: true, host: '127.0.0.1' },
}));
