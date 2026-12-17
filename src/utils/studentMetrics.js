export const calculateAverage = values => (
  values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : 0
)

export const getNumericMarks = student => (
  student.marks.map(mark => Number(mark.score)).filter(Number.isFinite)
)

export const getStudentAverage = student => (
  calculateAverage(getNumericMarks(student))
)
