import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `npm run build` writes straight into Spring Boot's static folder, so the backend
// serves the app on :8080. `npm run dev` serves it on :5173 and proxies API calls.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../src/main/resources/static',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/auth': 'http://localhost:8080',
      '/rides': 'http://localhost:8080',
    },
  },
})
