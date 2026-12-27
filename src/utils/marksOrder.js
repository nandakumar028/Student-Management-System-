const rollCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function sortByRoll(students) {
  return [...students].sort((a, b) => rollCollator.compare(String(a.id), String(b.id)) || String(a.id).localeCompare(String(b.id)))
}

export function marksBySemester(marks) {
  const groups = new Map()
  for (const mark of marks) {
    if (!groups.has(mark.semester)) groups.set(mark.semester, [])
    groups.get(mark.semester).push(mark)
  }
  return [...groups.entries()].sort(([a], [b]) => Number(a) - Number(b))
}

export function marksStudentFromHash(hash) {
  if (!hash.startsWith('#/marks/')) return null
  try { return decodeURIComponent(hash.slice('#/marks/'.length)) || null } catch { return null }
}
