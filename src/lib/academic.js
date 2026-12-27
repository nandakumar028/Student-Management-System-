export const defaultScale = [
  { min: 90, point: 10 }, { min: 80, point: 9 }, { min: 70, point: 8 },
  { min: 60, point: 7 }, { min: 50, point: 6 }, { min: 40, point: 5 }, { min: 0, point: 0 },
]

const names = ['Aarav Sharma', 'Diya Patel', 'Rohan Mehta', 'Ananya Reddy', 'Arjun Nair', 'Meera Iyer', 'Kabir Singh', 'Priya Rao']
const subjects = ['Mathematics', 'Data Structures', 'Computer Networks', 'Database Systems']
export function makeDemo() {
  return names.map((name, i) => ({
    id: `ST${String(i + 1).padStart(3, '0')}`, name, email: '', course: i < 5 ? 'Computer Science' : 'Information Technology',
    year: 2, status: 'Active',
    marks: [1, 2, 3].flatMap(semester => subjects.map((subject, j) => ({ id: `m${semester}-${j}`, subject, semester, score: 60 + ((i * 7 + j * 9 + semester * 3) % 39), credits: 4 }))),
    attendance: Array.from({ length: 10 }, (_, j) => ({ id: `a${j}`, date: `2026-09-${String(j + 1).padStart(2, '0')}`, present: (j + i) % 9 !== 0 })),
  }))
}
export const average = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
export const numericMarks = student => student.marks.filter(mark => Number.isFinite(mark.score)).map(mark => mark.score)
export const studentAverage = student => average(numericMarks(student))
export const attendanceRate = student => student.attendance.length
  ? 100 * student.attendance.filter(entry => entry.present).length / student.attendance.length
  : Number.isFinite(student.attendancePercent) ? student.attendancePercent : null
export function gradePoint(score, scale) {
  return [...scale].sort((a, b) => b.min - a.min).find(item => score >= item.min)?.point ?? 0
}
export function cgpa(student, scale) {
  if (!student.marks.length || student.marks.some(mark => !Number.isFinite(mark.score) || !Number.isFinite(mark.credits) || mark.credits <= 0)) return null
  const credits = student.marks.reduce((sum, mark) => sum + mark.credits, 0)
  return student.marks.reduce((sum, mark) => sum + gradePoint(mark.score, scale) * mark.credits, 0) / credits
}
export const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
export const format = (value, suffix = '%') => value == null ? '—' : `${value.toFixed(1)}${suffix}`
export function loadData(bcaStudents = []) {
  try {
    const saved = JSON.parse(localStorage.getItem('academic-dashboard-v1'))
    if (saved && Array.isArray(saved.students) && Array.isArray(saved.scale)) {
      if (bcaStudents.length && JSON.stringify(saved.students) === JSON.stringify(makeDemo())) {
        return { students: bcaStudents, scale: saved.scale, source: 'BCA' }
      }
      return saved
    }
  } catch { /* Start with demo data if storage is unavailable or unreadable. */ }
  return bcaStudents.length ? { students: bcaStudents, scale: defaultScale, source: 'BCA' } : { students: makeDemo(), scale: defaultScale }
}

export const blankStudent = () => ({ id: '', name: '', email: '', course: '', year: 1, status: 'Active', marks: [], attendance: [] })
