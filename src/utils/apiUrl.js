// Optional API Gateway base URL, including its stage if applicable.
export function apiUrl(path, base = import.meta.env?.VITE_API_BASE_URL ?? '') {
  return base.trim().replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '')
}
