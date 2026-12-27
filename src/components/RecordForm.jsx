import { useState } from 'react'
import { uid } from '../lib/academic.js'
import Field from './Field.jsx'
import { ScanLine } from 'lucide-react'
import ImageScanner from './ImageScanner.jsx'
import AttendanceCapture from './AttendanceCapture.jsx'
import { attendancePhotoUrl, uploadAttendancePhoto } from '../utils/attendancePhoto.js'

const number = value => Number(value)
const today = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export default function RecordForm({ kind, record, initial, students, selected, databaseConnected, onSave, onClose }) {
  const isMark = kind === 'mark'
  const [studentId, setStudentId] = useState(selected ?? students[0]?.id ?? '')
  const [form, setForm] = useState(record ?? initial ?? (isMark ? { id: uid(), subject: '', semester: 1, score: '', credits: '', result: '' } : { id: uid(), date: today(), present: true }))
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState('')
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
  function applyScan(task, result) {
    const updates = {}
    if (/^\d{4}-\d{2}-\d{2}$/.test(result.date ?? '')) updates.date = result.date
    if (typeof result.present === 'boolean') updates.present = result.present
    setForm(prev => ({ ...prev, ...updates }))
    if (!record && result.registration_number) {
      const match = students.find(s => s.id.toLowerCase() === result.registration_number.trim().toLowerCase())
      setStudentId(match?.id ?? '')
      if (!match) setError('No matching roll number. Select the student manually.')
    }
    setScanning(false)
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!studentId) return setError('Add a student first.')
    if (isMark && !form.subject.trim()) return setError('Enter a subject.')
    const owner = students.find(s => s.id === studentId)
    const existing = isMark ? owner?.marks : owner?.attendance
    if (existing?.some(r => r.id !== form.id && (isMark
      ? r.semester === number(form.semester) && r.subject.toLowerCase() === form.subject.trim().toLowerCase()
      : r.date === form.date))) return setError(isMark ? 'This subject already has a result in that semester.' : 'Attendance already exists for this date.')
    if (!isMark && photo && !databaseConnected) return setError('Connect to Supabase before saving an attendance photo.')
    if (!isMark && photo) {
      setBusy(true); setError('')
      try { await uploadAttendancePhoto(studentId, form.id, photo) }
      catch (error) { setError(error.message || 'Could not save the photo.'); setBusy(false); return }
      setBusy(false)
    }
    onSave(studentId, isMark ? { ...form, subject: form.subject.trim(), semester: number(form.semester), score: form.result ? null : number(form.score), credits: form.credits === '' || form.credits == null ? null : number(form.credits), result: form.result || '' } : { ...form, ...(photo ? { hasPhoto: true } : {}) })
  }
  if (scanning) return <ImageScanner fixedTask="attendance" onExtract={applyScan} onClose={() => setScanning(false)}/>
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
  </div>
  {!isMark && <div className="attendance-tools">
    <button type="button" className="secondary" onClick={() => setScanning(true)}><ScanLine size={16}/> Scan attendance sheet</button>
    <AttendanceCapture photo={photo} onChange={setPhoto}/>
    {record?.hasPhoto && !photo && <a className="secondary" href={attendancePhotoUrl(studentId, form.id)} target="_blank" rel="noreferrer">View saved photo</a>}
  </div>}
  {error && <p className="error" role="alert">{error}</p>}
  <div className="actions"><button type="button" className="secondary" onClick={onClose} disabled={busy}>Cancel</button>
    <button className="primary" disabled={busy}>{busy ? 'Saving photo...' : 'Save record'}</button></div></form>
}
