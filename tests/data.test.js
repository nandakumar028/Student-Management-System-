import test from 'node:test'
import assert from 'node:assert/strict'
import { attendanceRate, average, cgpa, defaultScale, gradePoint, makeDemo, studentAverage } from '../src/lib/academic.js'
import { filterStudents } from '../src/utils/filterStudents.js'

test('empty records have no average or attendance', () => {
  const student = { marks: [], attendance: [] }
  assert.equal(studentAverage(student), null)
  assert.equal(attendanceRate(student), null)
  assert.equal(cgpa(student, defaultScale), null)
  assert.equal(average([]), null)
})

test('CGPA weights grade points by credits', () => {
  const student = { marks: [{ score: 95, credits: 3 }, { score: 75, credits: 1 }] }
  assert.equal(cgpa(student, defaultScale), 9.5)
  assert.equal(gradePoint(39, defaultScale), 0)
  assert.equal(gradePoint(80, defaultScale), 9)
})

test('attendance and search use student records', () => {
  const students = makeDemo()
  assert.equal(attendanceRate(students[0]), 80)
  assert.equal(filterStudents(students, 'ST001')[0].id, 'ST001')
  assert.equal(filterStudents(students, 'mathematics').length, students.length)
  assert.equal(filterStudents(students, 'no matching student').length, 0)
})


test('unresolved results and missing credits do not produce a CGPA', () => {
  assert.equal(cgpa({ marks: [{ score: 85, credits: null }] }, defaultScale), null)
  assert.equal(cgpa({ marks: [{ score: null, credits: 4 }] }, defaultScale), null)
  assert.equal(studentAverage({ marks: [{ score: 80 }, { score: null, result: 'RA' }] }), 80)
})
