import { useState } from 'react'
import { ScanLine } from 'lucide-react'
import Field from './Field.jsx'
import ImageScanner from './ImageScanner.jsx'
import { blankStudent } from '../lib/academic.js'
import { studentDetailFields, studentFieldsFromScan } from '../utils/studentExtraction.js'

const number = value => Number(value)

export default function StudentForm({ student, initial, students, onSave, onClose }) {
  const [form, setForm] = useState(student ?? initial ?? blankStudent())
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [expanded, setExpanded] = useState(Boolean((student ?? initial)?.profileDetails))
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
  function changeDetail(key, value) {
    setForm(prev => ({ ...prev, profileDetails: { ...(prev.profileDetails ?? {}), [key]: value } }))
  }
  function applyScan(task, result) {
    const { profileDetails, ...fields } = studentFieldsFromScan(result)
    setForm(prev => ({ ...prev, ...fields,
      profileDetails: { ...(prev.profileDetails ?? {}), ...(profileDetails ?? {}) } }))
    setExpanded(true); setScanning(false); setError('')
  }
  function submit(e) {
    e.preventDefault()
    const id = form.id.trim()
    if (students.some(s => s.id.toLowerCase() === id.toLowerCase() && s.id !== student?.id)) return setError('This roll number already exists.')
    if (!id || !form.name.trim() || !form.course.trim()) return setError('Enter a roll number, name and course.')
    onSave({ ...form, id, name: form.name.trim(), course: form.course.trim(), email: (form.email ?? '').trim(), year: form.year ? number(form.year) : null })
  }
  if (scanning) return <ImageScanner fixedTask="student" onExtract={applyScan} onClose={() => setScanning(false)}/>
  return <form onSubmit={submit}>
    {!student && <div className="student-scan-entry">
      <div><b>Fill from a photo</b><small>Upload a document or use the camera, then review the fields.</small></div>
      <button type="button" className="secondary" onClick={() => setScanning(true)}><ScanLine size={16}/> Scan student</button>
    </div>}
    <div className="form-grid">
      <Field label="Roll number"><input required value={form.id ?? ''} onChange={e => change('id', e.target.value)}/></Field>
      <Field label="Full name"><input required value={form.name ?? ''} onChange={e => change('name', e.target.value)}/></Field>
      <Field label="Course"><input required value={form.course ?? ''} onChange={e => change('course', e.target.value)}/></Field>
      <Field label="Year"><select value={form.year ?? ''} onChange={e => change('year', e.target.value)}><option value="">Unspecified</option>{[1,2,3,4,5,6].map(y => <option key={y}>{y}</option>)}</select></Field>
      <Field label="Email"><input type="email" value={form.email ?? ''} onChange={e => change('email', e.target.value)}/></Field>
      <Field label="Status"><select value={form.status ?? 'Unspecified'} onChange={e => change('status', e.target.value)}><option>Active</option><option>Inactive</option><option>Unspecified</option></select></Field>
    </div>
    <button type="button" className="secondary profile-expand" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
      {expanded ? 'Hide additional details' : 'Add personal and parent details'}
    </button>
    {expanded && <div className="form-grid profile-form-details">{studentDetailFields.map(([key, label]) =>
      <Field key={key} label={label}><input value={form.profileDetails?.[key] ?? ''} onChange={e => changeDetail(key, e.target.value)}/></Field>)}</div>}
    {error && <p className="error">{error}</p>}
    <div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save student</button></div>
  </form>
}
