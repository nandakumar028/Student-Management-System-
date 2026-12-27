import test from 'node:test'
import assert from 'node:assert/strict'
import { sortByRoll, marksBySemester, marksStudentFromHash } from '../src/utils/marksOrder.js'

test('roll numbers sort naturally without modifying the input', () => {
  const students = [{ id: 'ST10' }, { id: 'ST2' }, { id: 'ST1' }]
  assert.deepEqual(sortByRoll(students).map(s => s.id), ['ST1', 'ST2', 'ST10'])
  assert.equal(students[0].id, 'ST10')
})

test('semesters sort while subjects retain their source order', () => {
  const marks = [{ semester: 2, subject: 'C' }, { semester: 1, subject: 'B' }, { semester: 1, subject: 'A' }]
  const groups = marksBySemester(marks)
  assert.deepEqual(groups.map(([n]) => n), [1, 2])
  assert.deepEqual(groups[0][1].map(m => m.subject), ['B', 'A'])
})

test('student result links decode roll numbers safely', () => {
  assert.equal(marksStudentFromHash('#/marks/ST%201'), 'ST 1')
  assert.equal(marksStudentFromHash('#/marks'), null)
  assert.equal(marksStudentFromHash('#/marks/%'), null)
})
