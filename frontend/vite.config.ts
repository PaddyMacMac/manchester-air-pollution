/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const backend = process.env.MTP_BACKEND_URL ?? 'http://localhost:8080'

/**
 * The static version also has to run when its index.html is opened straight from disk (file://),
 * where browsers refuse module scripts and anything marked crossorigin. So it is built as one plain
 * script, with its CSS inside, and this plugin loads it as a deferred classic script.
 */
const plainScript: Plugin = {
  name: 'mtp-plain-script',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html.replace(/<script type="module" crossorigin /g, '<script defer '),
  },
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: mode === 'demo' ? [react(), plainScript] : [react()],
  server: {
    port: 5173,
    // The dev server forwards API calls to Spring Boot, so the browser sees a single origin.
    proxy: {
      '/api': backend,
      '/actuator': backend,
    },
  },
  build:
    mode === 'demo'
      ? {
          // One script for the whole static version, sample month included (about 3 MB, 0.9 MB gzipped).
          chunkSizeWarningLimit: 3200,
          modulePreload: false,
          rolldownOptions: {
            output: { format: 'iife', codeSplitting: false },
            // Vite's wrapper around the lazily loaded map passes import.meta.url, which a plain script
            // lacks; with everything in one file the wrapper has nothing to load, so it goes unused.
            onLog: (level, log, handler) => {
              if (log.code !== 'EMPTY_IMPORT_META') handler(level, log)
            },
          },
        }
      : {
          // Recharts is the bulk of the bundle; one vendor chunk keeps caching simple.
          chunkSizeWarningLimit: 900,
        },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Playwright owns e2e/; Vitest runs the unit and component tests next to the code.
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
}))
