export function filterStudents(students, search) {
  const query = search.trim().toLowerCase()

  if (!query) {
    return students
  }

  return students.filter(student => {
    const searchableValues = [
      student.id,
      student.rollNumber,
      student.name,
      student.course,
      student.year,
      student.attendance,
      ...(student.marks ?? []).flatMap(mark => [
        mark.semester,
        mark.subject,
        mark.score,
      ]),
    ]

    return searchableValues.some(value =>
      String(value ?? '').toLowerCase().includes(query),
    )
  })
}
