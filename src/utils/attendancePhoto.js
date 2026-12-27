import { apiUrl } from './apiUrl.js'
﻿export function attendancePhotoUrl(student, record) {
  return apiUrl('/api/attendance/photo') + '?' + new URLSearchParams({ student, record }).toString()
}

export async function uploadAttendancePhoto(student, record, image) {
  const response = await fetch(apiUrl('/api/attendance/photo'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student, record, image }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Could not save the attendance photo.')
}
