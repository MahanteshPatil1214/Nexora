import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    environmentOptions: {
      jsdom: {
        // Keep failed-refresh tests on /login so the interceptor does not
        // attempt a jsdom navigation.
        url: 'http://localhost/login',
      },
    },
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    restoreMocks: true,
    clearMocks: true,
  },
})
