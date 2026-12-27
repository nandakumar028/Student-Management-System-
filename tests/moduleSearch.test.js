import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesMark, searchAttendance, searchDirectory, searchMarks, searchNotes } from '../src/utils/moduleSearch.js'

const students = [
  { id: 'B01', name: 'Asha', course: 'BCA', marks: [{ subject: 'Database', semester: 2, score: 81 }],
    attendance: [{ date: '2026-01-01', present: true }, { date: '2026-01-02', present: false }] },
  { id: 'B02', name: 'Ravi', course: 'BCA', marks: [{ subject: 'Math', semester: 1, score: 70 }],
    attendance: [{ date: '2026-01-02', present: true }] },
]

test('directory search excludes subject and attendance fields', () => {
  assert.equal(searchDirectory(students, 'Database').length, 0)
  assert.equal(searchDirectory(students, 'asha')[0].id, 'B01')
})

test('marks search matches subjects and semesters', () => {
  assert.equal(searchMarks(students, 'database')[0].id, 'B01')
  assert.equal(matchesMark(students[1].marks[0], '2'), false)
})

test('attendance search filters matching records without changing source data', () => {
  const result = searchAttendance(students, 'absent')
  assert.equal(result.length, 1)
  assert.equal(result[0].attendance.length, 1)
  assert.equal(students[0].attendance.length, 2)
})

test('notes search includes note fields', () => {
  const notes = [{ title: 'Meeting', details: [{ label: 'Room', value: 'Lab 2' }] }]
  assert.equal(searchNotes(notes, 'lab 2').length, 1)
  assert.equal(searchNotes(notes, 'database').length, 0)
})
