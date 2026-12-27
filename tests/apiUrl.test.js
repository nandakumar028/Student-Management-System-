import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveApiUrl } from '../src/utils/apiUrl.js'

test('database and attendance use the database endpoint, AI uses the Python endpoint', () => {
  const env = {
    VITE_DATABASE_API_BASE_URL: 'https://database.example/',
    VITE_PYTHON_API_BASE_URL: 'https://python.example/prod/',
    VITE_API_BASE_URL: 'https://shared.example',
  }
  assert.equal(resolveApiUrl('/api/database/status', env), 'https://database.example/api/database/status')
  assert.equal(resolveApiUrl('/api/attendance/photo', env), 'https://database.example/api/attendance/photo')
  assert.equal(resolveApiUrl('/api/ai/status', env), 'https://python.example/prod/api/ai/status')
})

test('shared and local URLs remain supported', () => {
  assert.equal(resolveApiUrl('/api/ai/status', { VITE_API_BASE_URL: 'https://shared.example/' }), 'https://shared.example/api/ai/status')
  assert.equal(resolveApiUrl('/api/database/status'), '/api/database/status')
})
