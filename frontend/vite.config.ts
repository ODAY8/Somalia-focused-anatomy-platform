import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/]three[\\/]/.test(id)) {
            return 'vendor-three';
          }
          if (/node_modules[\\/]@react-three[\\/]/.test(id)) {
            return 'vendor-r3f';
          }
          if (/node_modules[\\/]react-router/.test(id)) {
            return 'vendor-router';
          }
          if (/marrowStructureIndex/.test(id)) {
            return 'data-marrow-index';
          }
          return undefined;
        },
      },
    },
  },
});
