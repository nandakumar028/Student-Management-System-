import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api/ai': 'http://127.0.0.1:8001', '/api/database': 'http://127.0.0.1:8001' } },
  preview: { proxy: { '/api/ai': 'http://127.0.0.1:8001', '/api/database': 'http://127.0.0.1:8001' } },
})
