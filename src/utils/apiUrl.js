// Separate service URLs are optional. Both fall back to the shared API URL.
export function resolveApiUrl(path, env = {}, base) {
  const normalized = '/' + path.replace(/^\/+/, '')
  const serviceBase = normalized.startsWith('/api/ai/')
    ? env.VITE_PYTHON_API_BASE_URL : env.VITE_DATABASE_API_BASE_URL
  const url = base ?? (serviceBase || env.VITE_API_BASE_URL || '')
  return url.trim().replace(/\/+$/, '') + normalized
}

export function apiUrl(path, base) {
  return resolveApiUrl(path, import.meta.env ?? {}, base)
}
