import { fileURLToPath, URL } from 'node:url'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { scaffoldModulePlugin } from './vite/scaffoldModulePlugin.js'

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '')
  const apiKey = serverEnv.X_API_KEYS

  return {
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        '/api/v1': {
          target: serverEnv.API_UPSTREAM || 'http://localhost:3000',
          changeOrigin: true,
          // ***** Start Form Builder Testing *****
          timeout: 900_000,
          proxyTimeout: 900_000,
          // **** End Form Builder Testing ****
          configure(proxy) {
            proxy.on('proxyReq', (proxyRequest) => {
              if (apiKey) proxyRequest.setHeader('X-API-Key', apiKey)
            })
          },
        },
        // ***** Start Form Builder Testing *****
        '/health': {
          target: serverEnv.API_UPSTREAM || 'http://localhost:3000',
          changeOrigin: true,
        },
        // **** End Form Builder Testing *****
      },
    },
    preview: {
      port: 5173,
      strictPort: true,
    },
    plugins: [react(), scaffoldModulePlugin()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
    },
  }
})
