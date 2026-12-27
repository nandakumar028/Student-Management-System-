const matches = (values, query) => {
  const term = query.trim().toLowerCase()
  return !term || values.some(value => String(value ?? '').toLowerCase().includes(term))
}

const identity = student => [student.id, student.name, student.course, student.year, student.status]

export function searchDirectory(students, query) {
  return students.filter(student => matches([...identity(student), student.email], query))
}

export function matchesMark(mark, query) {
  return matches([mark.subject, mark.semester, mark.score, mark.result, mark.credits], query)
}

export function searchMarks(students, query) {
  return students.filter(student => matches(identity(student), query) || student.marks.some(mark => matchesMark(mark, query)))
}

export function searchAttendance(students, query) {
  if (!query.trim()) return students
  return students.map(student => {
    const all = matches(identity(student), query)
    const attendance = all ? student.attendance : student.attendance.filter(entry =>
      matches([entry.date, entry.present ? 'Present' : 'Absent'], query))
    return { ...student, attendance }
  }).filter(student => student.attendance.length)
}

export function searchNotes(notes, query) {
  return notes.filter(note => matches([note.title, ...(note.details ?? []).flatMap(field => [field.label, field.value])], query))
}
