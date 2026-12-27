import { useState } from 'react'
import { uid } from '../lib/academic.js'
import Field from './Field.jsx'

const number = value => Number(value)
const today = () => new Date().toLocaleDateString('en-CA')

export default function RecordForm({ kind, record, initial, students, selected, onSave, onClose }) {
  const isMark = kind === 'mark'
  const [studentId, setStudentId] = useState(selected ?? students[0]?.id ?? '')
  const [form, setForm] = useState(record ?? initial ?? (isMark ? { id: uid(), subject: '', semester: 1, score: '', credits: '', result: '' } : { id: uid(), date: today(), present: true }))
  const [error, setError] = useState('')
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
  function submit(e) {
    e.preventDefault()
    if (!studentId) return setError('Add a student first.')
    if (isMark && !form.subject.trim()) return setError('Enter a subject.')
    const owner = students.find(s => s.id === studentId)
    const existing = isMark ? owner?.marks : owner?.attendance
    if (existing?.some(r => r.id !== form.id && (isMark
      ? r.semester === number(form.semester) && r.subject.toLowerCase() === form.subject.trim().toLowerCase()
      : r.date === form.date))) return setError(isMark ? 'This subject already has a result in that semester.' : 'Attendance already exists for this date.')
    onSave(studentId, isMark ? { ...form, subject: form.subject.trim(), semester: number(form.semester), score: form.result ? null : number(form.score), credits: form.credits === '' || form.credits == null ? null : number(form.credits), result: form.result || '' } : form)
  }
  return <form onSubmit={submit}><div className="form-grid">
    <Field label="Student"><select required disabled={!!record} value={studentId} onChange={e => setStudentId(e.target.value)}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.name} · {s.id}</option>)}</select></Field>
    {isMark ? <>
      <Field label="Subject"><input required value={form.subject} onChange={e => change('subject', e.target.value)}/></Field>
      <Field label="Semester"><select required value={form.semester ?? ''} onChange={e => change('semester', e.target.value)}><option value="">Select semester</option>{[1,2,3,4,5,6,7,8].map(n => <option key={n}>{n}</option>)}</select></Field>
      <Field label="Result type"><select value={form.result || ''} onChange={e => change('result', e.target.value)}><option value="">Numeric marks</option><option value="RA">RA</option><option value="AAA">AAA</option></select></Field>
      {!form.result && <Field label="Marks (%)"><input required type="number" min="0" max="100" step="0.01" value={form.score ?? ''} onChange={e => change('score', e.target.value)}/></Field>}
      <Field label="Credits (optional)"><input type="number" min="0.01" max="100" step="0.01" value={form.credits ?? ''} onChange={e => change('credits', e.target.value)}/></Field>
    </> : <>
      <Field label="Date"><input required type="date" value={form.date} onChange={e => change('date', e.target.value)}/></Field>
      <Field label="Attendance"><select required value={form.present == null ? '' : form.present ? 'present' : 'absent'} onChange={e => change('present', e.target.value === 'present')}><option value="">Select attendance</option><option value="present">Present</option><option value="absent">Absent</option></select></Field>
    </>}
  </div>{error && <p className="error">{error}</p>}<div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save record</button></div></form>
}
