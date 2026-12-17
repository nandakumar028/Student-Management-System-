const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000')
  .replace(/\/+$/, '')

async function request(path, accessToken, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The student API returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(payload.error || 'The student API request failed.')
  }

  return payload
}

export function fetchStudents(accessToken) {
  return request('/api/students', accessToken)
}

export function createStudent(accessToken, student) {
  return request('/api/students', accessToken, {
    method: 'POST',
    body: JSON.stringify(student),
  })
}
