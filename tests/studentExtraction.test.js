import test from 'node:test'
import assert from 'node:assert/strict'
import { studentFieldsFromScan } from '../src/utils/studentExtraction.js'

test('student scan maps visible fields and ignores unknown labels', () => {
  const result = studentFieldsFromScan({ registration_number: ' R1 ', name: ' Sample ', year: 2,
    details: [{ label: 'Father name', value: ' Parent ' }, { label: 'Student mobile', value: '123' },
      { label: 'Government ID', value: 'ignored' }] })
  assert.deepEqual(result, { id: 'R1', name: 'Sample', year: 2,
    profileDetails: { fatherName: 'Parent', studentMobile: '123' } })
})

test('missing scan fields do not overwrite the form', () => {
  assert.deepEqual(studentFieldsFromScan({ name: null, year: 9, details: [] }), {})
})
