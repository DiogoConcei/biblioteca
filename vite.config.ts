// vite.config.ts
import { defineConfig } from 'vite';
import path from 'node:path';
import electron from 'vite-plugin-electron/simple';
import react from '@vitejs/plugin-react';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, 'shared'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        importers: [
          {
            findFileUrl(url: string) {
              if (!url.startsWith('@/')) return null;
              return new URL('file://' + path.resolve(__dirname, 'src', url.slice(2)));
            },
          },
        ],
      },
    },
  },
  base: './',
  plugins: [
    react(),

    electron({
      // ─── PROCESSO MAIN ─────────────────────────────
      main: {
        // Aqui vai apontar para o seu main.ts
        entry: 'electron/main.ts',

        // ESTE bloco “vite” deve ficar exatamente assim:
        vite: {
          resolve: {
            alias: {
              '@shared': path.resolve(__dirname, 'shared'),
            },
          },
          build: {
            // 1) Define que, no bundle do main, o módulo 'sharp' é external
            rollupOptions: {
              external: ['sharp', '@napi-rs/canvas'],
            },
          },
        },
      },

      // ─── PROCESSO PRELOAD ───────────────────────────
      preload: {
        // “input” deve apontar para o seu preload.ts
        input: path.join(__dirname, 'electron/preload.ts'),

        // O bloco “vite” para o preload:
        vite: {
          resolve: {
            alias: {
              '@shared': path.resolve(__dirname, 'shared'),
            },
          },
          build: {
            // 2) Define que, no bundle do preload, o 'sharp' é external
            rollupOptions: {
              external: ['sharp'],
            },
          },
        },
      },

      // ─── PROCESSO RENDERER (React) ──────────────────
      // Mantemos exatamente o que você já tinha:
      renderer: process.env.NODE_ENV === 'test' ? undefined : {},
    }),
  ],
});
