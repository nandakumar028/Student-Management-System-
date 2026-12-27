import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const baselineFile = fileURLToPath(new URL('./src/data/bca-students.json', import.meta.url))
const baselineModule = 'virtual:student-baseline'
const backend = 'http://127.0.0.1:8001'
const proxy = { '/api/ai': backend, '/api/database': backend, '/api/attendance': backend }

export default defineConfig(({ command, isPreview }) => {
  const localBaseline = command === 'serve' && !isPreview
  return {
    plugins: [
      react(),
      {
        name: 'student-baseline',
        resolveId(id) { if (id === baselineModule) return '\0student-baseline' },
        load(id) {
          if (id !== '\0student-baseline') return
          const students = localBaseline && existsSync(baselineFile)
            ? JSON.parse(readFileSync(baselineFile, 'utf8')) : []
          return 'export default ' + JSON.stringify(students)
        },
      },
    ],
    server: { proxy },
    preview: { proxy },
  }
})
