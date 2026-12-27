import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownToLine, BookOpen, CalendarDays, Camera, Check, Database, FileText, ChevronRight, GraduationCap, LayoutDashboard, PanelLeft, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { attendanceRate, average, cgpa, defaultScale, format, loadData, makeDemo, studentAverage, uid } from './data.js'
import { filterStudents } from './utils/filterStudents.js'
import ImageScanner from './ImageScanner.jsx'
import NoteForm from './NoteForm.jsx'
import MarksResults from './MarksResults.jsx'
import DatabasePanel from './DatabasePanel.jsx'
import { useDatabaseSync } from './useDatabaseSync.js'
import { marksStudentFromHash } from './utils/marksOrder.js'
const bcaFiles = import.meta.glob('./data/bca-students.json', { eager: true, import: 'default' })
const bcaStudents = Object.values(bcaFiles)[0] ?? []

const links = [
  ['Overview', LayoutDashboard], ['Students', Users], ['Marks & Results', BookOpen],
  ['Attendance', CalendarDays], ['CGPA Calculator', Activity], ['Notes', FileText], ['Database', Database],
]
const blankStudent = () => ({ id: '', name: '', email: '', course: '', year: 1, status: 'Active', marks: [], attendance: [] })
const today = () => new Date().toLocaleDateString('en-CA')
const number = value => Number(value)

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}
function Modal({ title, children, onClose }) {
  useEffect(() => {
    const key = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return <div className="overlay" onMouseDown={onClose}><section role="dialog" aria-modal="true" aria-label={title} className="modal" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18}/></button></div>
    {children}
  </section></div>
}
function StudentForm({ student, initial, students, onSave, onClose }) {
  const [form, setForm] = useState(student ?? initial ?? blankStudent())
  const [error, setError] = useState('')
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
  function submit(e) {
    e.preventDefault()
    const id = form.id.trim()
    if (students.some(s => s.id.toLowerCase() === id.toLowerCase() && s.id !== student?.id)) return setError('This roll number already exists.')
    if (!id || !form.name.trim() || !form.course.trim()) return setError('Enter a roll number, name and course.')
    onSave({ ...form, id, name: form.name.trim(), course: form.course.trim(), email: form.email.trim(), year: form.year ? number(form.year) : null })
  }
  return <form onSubmit={submit}><div className="form-grid">
    <Field label="Roll number"><input required value={form.id} onChange={e => change('id', e.target.value)}/></Field>
    <Field label="Full name"><input required value={form.name} onChange={e => change('name', e.target.value)}/></Field>
    <Field label="Course"><input required value={form.course} onChange={e => change('course', e.target.value)}/></Field>
    <Field label="Year"><select value={form.year ?? ''} onChange={e => change('year', e.target.value)}><option value="">Unspecified</option>{[1,2,3,4,5,6].map(y => <option key={y}>{y}</option>)}</select></Field>
    <Field label="Email"><input type="email" value={form.email} onChange={e => change('email', e.target.value)}/></Field>
    <Field label="Status"><select value={form.status} onChange={e => change('status', e.target.value)}><option>Active</option><option>Inactive</option><option>Unspecified</option></select></Field>
  </div>{error && <p className="error">{error}</p>}<div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save student</button></div></form>
}
function RecordForm({ kind, record, initial, students, selected, onSave, onClose }) {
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
function Stat({ title, value, note, icon: Icon }) {
  return <article className="stat"><div className="stat-top"><span className="stat-title">{title}</span><span className="metric-icon"><Icon size={18}/></span></div><strong>{value}</strong>
    <div className="stat-foot"><small>{note}</small></div></article>
}
function StudentList({ students, onOpen, onEdit, onDelete }) {
  return <div className="table-wrap"><table><thead><tr><th>Student</th><th>Roll number</th><th>Course</th><th>Year</th><th>Marks</th><th>Attendance</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>{students.map(s => <tr key={s.id}><td><button className="person" onClick={() => onOpen(s.id)}><span className="avatar">{s.name.split(/\s+/).slice(0,2).map(w => w[0]).join('')}</span><span>{s.name}</span></button></td>
      <td className="muted">{s.id}</td><td>{s.course}</td><td>{s.year ?? '—'}</td><td>{format(studentAverage(s))}</td><td>{format(attendanceRate(s))}</td>
      <td><span className={'badge ' + (s.status === 'Active' ? 'good' : 'neutral')}>{s.status}</span></td>
      <td><div className="row-actions"><button className="icon-btn" aria-label={'Edit ' + s.name} onClick={() => onEdit(s)}><Pencil size={15}/></button><button className="icon-btn" aria-label={'Delete ' + s.name} onClick={() => onDelete(s)}><Trash2 size={15}/></button></div></td></tr>)}
      {!students.length && <tr><td colSpan="8" className="empty">No students found.</td></tr>}</tbody></table></div>
}
function Overview({ students, visible, scale, listProps, go }) {
  const [period, setPeriod] = useState('All')
  const marks = students.flatMap(s => s.marks.map(m => m.score).filter(Number.isFinite))
  const attendance = students.map(attendanceRate).filter(v => v !== null)
  const points = students.map(s => cgpa(s, scale)).filter(v => v !== null)
  const allChart = Array.from({ length: 8 }, (_, i) => ({ semester: 'Sem ' + (i + 1), index: i + 1,
    marks: average(students.flatMap(s => s.marks.filter(m => m.semester === i + 1).map(m => m.score).filter(Number.isFinite))) })).filter(v => v.marks !== null)
  const chart = period === 'Last 2' ? allChart.slice(-2) : period === 'Last 4' ? allChart.slice(-4) : allChart
  return <>
    <div className="stats">
      <Stat title="Total students" value={students.length} note={new Set(students.map(s => s.course).filter(Boolean)).size + ' courses represented'} icon={Users}/>
      <Stat title="Average marks" value={format(average(marks))} note="Across numeric subject results" icon={BookOpen}/>
      <Stat title="Attendance rate" value={format(average(attendance))} note={attendance.length ? 'Average per student' : 'No attendance recorded'} icon={CalendarDays}/>
      <Stat title="Average CGPA" value={format(average(points), ' / 10')} note={points.length ? 'Credit-weighted per student' : 'Credits or results incomplete'} icon={Activity}/>
    </div>
    <section className="panel chart-panel"><div className="panel-head"><div><h2>Academic performance</h2><p>Average marks by semester</p></div>
      <div className="segmented" aria-label="Chart period">{['All', 'Last 4', 'Last 2'].map(p => <button key={p} aria-pressed={period === p} className={period === p ? 'selected' : ''} onClick={() => setPeriod(p)}>{p}</button>)}</div></div>
      <div className="chart">{chart.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 12, right: 14, left: -18, bottom: 0 }}>
        <defs><linearGradient id="performanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0f766e" stopOpacity={0.25}/><stop offset="100%" stopColor="#0f766e" stopOpacity={0.03}/></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0"/><XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="marks" name="Average marks" stroke="#0f766e" strokeWidth={2} fill="url(#performanceFill)" dot={{ r: 4 }}/></AreaChart></ResponsiveContainer> : <div className="empty">Add marks to see performance.</div>}</div>
    </section>
    <div className="overview-table"><div className="table-tabs"><div className="segmented">
      <button className="selected" aria-current="page">Students</button><button onClick={() => go('Marks & Results')}>Marks</button><button onClick={() => go('Attendance')}>Attendance</button>
    </div><button className="secondary" onClick={() => go('Students')}>View directory <ChevronRight size={15}/></button></div>
    <section className="panel"><div className="panel-head"><div><h2>Student directory</h2><p>Student records and academic summaries</p></div></div>
      <StudentList students={visible.slice(0,8)} {...listProps}/></section></div>
  </>
}
function Records({ kind, students, onAdd, onEdit, onDelete }) {
  const isMark = kind === 'mark'
  const rows = students.flatMap(s => (isMark ? s.marks : s.attendance).map(record => ({ student: s, record })))
  return <section className="panel"><div className="panel-head"><div><h2>{isMark ? 'Subject results' : 'Attendance records'}</h2><p>{rows.length} records</p></div><button className="primary" onClick={onAdd} disabled={!students.length}><Plus size={16}/> Add record</button></div>
    <div className="table-wrap"><table><thead><tr><th>Student</th>{isMark ? <><th>Subject</th><th>Semester</th><th>Marks</th><th>Credits</th><th>UE</th><th>IA</th><th>Sheet total</th></> : <><th>Date</th><th>Attendance</th></>}<th>Actions</th></tr></thead>
      <tbody>{rows.map(({ student, record }) => <tr key={student.id + record.id}><td>{student.name}<small className="sub">{student.id}</small></td>
        {isMark ? <><td>{record.subject}</td><td>{record.semester}</td><td>{Number.isFinite(record.score) ? record.score + '%' : record.result || '—'}</td><td>{record.credits ?? '—'}</td><td>{record.ue ?? '—'}</td><td>{record.ia ?? '—'}</td><td>{record.total ?? '—'}</td></> : <><td>{record.date}</td><td><span className={'badge ' + (record.present ? 'good' : 'bad')}>{record.present ? 'Present' : 'Absent'}</span></td></>}
        <td><div className="row-actions"><button className="icon-btn" aria-label="Edit record" onClick={() => onEdit(student, record)}><Pencil size={15}/></button><button className="icon-btn" aria-label="Delete record" onClick={() => onDelete(student, record)}><Trash2 size={15}/></button></div></td></tr>)}
        {!rows.length && <tr><td className="empty" colSpan="6">No records found.</td></tr>}</tbody></table></div>
  </section>
}
function Calculator({ students, scale, onScale }) {
  const [id, setId] = useState('')
  const [rows, setRows] = useState(scale)
  const [error, setError] = useState('')
  const student = students.find(s => s.id === id)
  function saveScale() {
    const next = rows.map(r => ({ min: number(r.min), point: number(r.point) }))
    if (rows.some(r => r.min === '' || r.point === '') || next.some(r => !Number.isFinite(r.min) || r.min < 0 || r.min > 100 || !Number.isFinite(r.point) || r.point < 0 || r.point > 10) || new Set(next.map(r => r.min)).size !== next.length || !next.some(r => r.min === 0)) return setError('Use unique thresholds from 0 to 100, points from 0 to 10, and include a zero threshold.')
    onScale(next); setRows(next); setError('Scale saved.')
  }
  return <><section className="panel padded"><h2>Credit-weighted CGPA</h2><p className="muted">Select a student to calculate their cumulative grade point average.</p>
    <Field label="Student"><select value={id} onChange={e => setId(e.target.value)}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.name} · {s.id}</option>)}</select></Field>
    {student && cgpa(student, scale) === null && <p className="muted">CGPA requires numeric results and credits for every subject.</p>}
    {student && <div className="result"><small>Calculated CGPA</small><strong>{format(cgpa(student, scale), ' / 10')}</strong><span>{student.marks.length && student.marks.every(m => Number.isFinite(m.credits)) ? student.marks.reduce((a,m) => a + m.credits, 0) + ' total credits' : 'Credits incomplete'}</span></div>}</section>
    <section className="panel padded"><h2>Grading scale</h2><p className="muted">Set your institution’s minimum marks and corresponding grade points. The default scale is illustrative.</p>
      <div className="scale-grid"><b>Minimum marks (%)</b><b>Grade point</b><span></span>{rows.map((r,i) => <div className="scale-row" key={i}>
        <input type="number" min="0" max="100" value={r.min} onChange={e => setRows(rows.map((v,j) => j === i ? { ...v, min: e.target.value } : v))}/>
        <input type="number" min="0" max="10" step="0.1" value={r.point} onChange={e => setRows(rows.map((v,j) => j === i ? { ...v, point: e.target.value } : v))}/>
        <button className="icon-btn" aria-label="Remove threshold" onClick={() => setRows(rows.filter((_,j) => i !== j))}><Trash2 size={15}/></button></div>)}</div>
      {error && <p className="muted" role="status">{error}</p>}<div className="actions"><button className="secondary" onClick={() => setRows([...rows, { min: '', point: '' }])}>Add threshold</button><button className="secondary" onClick={() => { setRows(defaultScale); setError('Default scale loaded. Save to apply.') }}>Reset</button><button className="primary" onClick={saveScale}><Check size={16}/> Save scale</button></div></section></>
}
export default function App() {
  const [data, setData] = useState(() => loadData(bcaStudents))
  const database = useDatabaseSync(data, setData)
  const [page, setPage] = useState(() => window.location.hash.startsWith('#/marks') ? 'Marks & Results' : 'Overview')
  const [marksStudent, setMarksStudent] = useState(() => marksStudentFromHash(window.location.hash))
  const [search, setSearch] = useState('')
  const [menu, setMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [modal, setModal] = useState(null)
  const [profile, setProfile] = useState(null)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    try { localStorage.setItem('academic-dashboard-v1', JSON.stringify(data)); setStorageError(false) } catch { setStorageError(true) }
  }, [data])
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer) }, [notice])
  const visible = useMemo(() => filterStudents(data.students, search), [data.students, search])
  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash
      setMarksStudent(marksStudentFromHash(hash))
      if (hash === '#/marks' || hash.startsWith('#/marks/')) setPage('Marks & Results')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  const close = () => setModal(null)
  function go(next) {
    if (window.location.hash.startsWith('#/marks')) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setMarksStudent(null); setPage(next); setMenu(false); setProfile(null); setSearch('')
  }
  function openMarks(id) {
    if (page !== 'Marks & Results') setSearch('')
    setPage('Marks & Results'); setMarksStudent(id); setProfile(null); setMenu(false)
    window.location.hash = '/marks/' + encodeURIComponent(id)
    window.scrollTo(0, 0)
  }
  function backToMarks() {
    setMarksStudent(null)
    window.location.hash = '/marks'
    window.scrollTo(0, 0)
  }
  function handleExtract(task, result) {
    const matched = data.students.find(s => s.id.toLowerCase() === (result.registration_number ?? '').trim().toLowerCase())
    if (task === 'student') {
      setModal({ type: 'student', initial: { ...blankStudent(), id: result.registration_number ?? '', name: result.name ?? '',
        email: result.email ?? '', course: result.course ?? '', year: result.year >= 1 && result.year <= 6 ? result.year : null, status: 'Unspecified' } })
    } else if (task === 'mark' || task === 'attendance') {
      const code = ['RA', 'AAA'].includes(result.result_code?.toUpperCase()) ? result.result_code.toUpperCase() : ''
      const initial = task === 'mark'
        ? { id: uid(), subject: result.subject ?? '', semester: result.semester >= 1 && result.semester <= 8 ? result.semester : '',
            score: result.score != null && result.score >= 0 && result.score <= 100 ? result.score : '', result: code,
            credits: result.credits > 0 && result.credits <= 100 ? result.credits : '' }
        : { id: uid(), date: /^\d{4}-\d{2}-\d{2}$/.test(result.date ?? '') ? result.date : '', present: result.present }
      setModal({ type: 'record', kind: task, selected: matched?.id ?? '', initial })
    } else {
      setModal({ type: 'note', initial: { title: result.title ?? '', details: result.details ?? [] } })
    }
    setNotice('Review the extracted fields before saving.')
  }
  function saveNote(note) {
    setData(d => ({ ...d, notes: [...(d.notes ?? []).filter(n => n.id !== note.id), note] }))
    close(); setNotice('Note saved.')
  }
  function removeNote(note) {
    setModal({ type: 'confirm', text: 'Delete this note?', action: () => setData(d => ({ ...d, notes: (d.notes ?? []).filter(n => n.id !== note.id) })) })
  }
  function saveStudent(student) {
    const old = modal.student
    if (old && profile === old.id) setProfile(student.id)
    setData(d => ({ ...d, students: old ? d.students.map(s => s.id === old.id ? student : s) : [...d.students, student] }))
    close(); setNotice('Student saved.')
  }
  function saveRecord(id, record) {
    const key = modal.kind === 'mark' ? 'marks' : 'attendance'
    setData(d => ({ ...d, students: d.students.map(s => s.id === id ? { ...s, [key]: modal.record ? s[key].map(r => r.id === record.id ? record : r) : [...s[key], record] } : s) }))
    close(); setNotice('Record saved.')
  }
  function removeStudent(student) { setModal({ type: 'confirm', text: 'Delete ' + student.name + ' and all their records?', action: () => {
    setData(d => ({ ...d, students: d.students.filter(s => s.id !== student.id) })); if (profile === student.id) setProfile(null)
  } }) }
  function removeRecord(kind, student, record) { setModal({ type: 'confirm', text: 'Delete this record for ' + student.name + '?', action: () => {
    const key = kind === 'mark' ? 'marks' : 'attendance'
    setData(d => ({ ...d, students: d.students.map(s => s.id === student.id ? { ...s, ...(kind === 'attendance' ? { attendancePercent: null } : {}), [key]: s[key].filter(r => r.id !== record.id) } : s) }))
  } }) }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'academic-dashboard.json'; a.click(); URL.revokeObjectURL(url)
  }
  const listProps = { onOpen: id => { setProfile(id); setPage('Students') }, onEdit: student => setModal({ type: 'student', student }), onDelete: removeStudent }
  const current = data.students.find(s => s.id === profile)
  return <div className={'shell ' + (collapsed ? 'collapsed' : '')}>
    {menu && <button className="backdrop" onClick={() => setMenu(false)} aria-label="Close navigation"/>}
    <aside className={'sidebar ' + (menu ? 'open' : '')}><div className="brand"><span><GraduationCap size={22}/></span><div className="brand-text">Academic Hub<small>BCA workspace</small></div></div>
      <div className="nav-label">Platform</div><nav>{links.map(([name, Icon]) => <button key={name} title={name} aria-label={name} aria-current={page === name ? 'page' : undefined} className={page === name ? 'nav active' : 'nav'} onClick={() => go(name)}><Icon size={17}/><span>{name}</span></button>)}</nav>
      <div className="side-bottom"><details className="workspace-tools"><summary>Workspace data</summary><div className="data-tools">
        <button className="nav" onClick={exportData}><ArrowDownToLine size={17}/><span>Export records</span></button>
        {bcaStudents.length > 0 && <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Replace all local records with the imported BCA dataset?', action: () => setData({ students: bcaStudents, scale: defaultScale, source: 'BCA' }) })}><BookOpen size={17}/><span>Load BCA dataset</span></button>}
        <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Replace all local records with the sample dataset?', action: () => setData({ students: makeDemo(), scale: defaultScale }) })}><Activity size={17}/><span>Restore sample data</span></button>
        <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Remove all students and records from this browser?', action: () => setData(d => ({ ...d, students: [] })) })}><Trash2 size={17}/><span>Clear records</span></button></div>
        </details><div className="workspace-card"><div className="workspace-avatar">AH</div><div className="workspace-text"><b>Academic Hub</b><small>Local workspace</small></div></div>
      </div>
    </aside>
    <main><header className="topbar"><div className="crumb">
      <button className="icon-btn sidebar-trigger" onClick={() => { if (window.matchMedia('(max-width: 850px)').matches) setMenu(true); else setCollapsed(v => !v) }} aria-label="Toggle sidebar"><PanelLeft size={19}/></button>
      <i className="header-separator"/><span>Academic Hub</span><ChevronRight size={14}/><b>{page}</b></div>
      <div className="top-actions"><button className="secondary scan-trigger" onClick={() => setModal({ type: 'scan' })}><Camera size={16}/> Scan image</button><label className="search"><Search size={16}/><input placeholder="Search students..." aria-label="Search students" value={search} onChange={e => { setSearch(e.target.value); if (profile) setProfile(null); if (page === 'Marks & Results' && marksStudent) backToMarks() }}/></label></div></header>
      <div className={'content ' + (page === 'Overview' ? 'overview-content' : '')}>
        <div className="page-head"><div><div className="eyebrow">ACADEMIC WORKSPACE</div><h1>{page === 'Marks & Results' && marksStudent ? 'Student marks' : current && page === 'Students' ? 'Student profile' : page}</h1>
          <p>{({ Overview: 'Monitor student performance and academic activity in one place.', Students: 'Manage student information and profiles.', 'Marks & Results': 'Manage semester-wise subject results.', Attendance: 'Track daily student attendance.', 'CGPA Calculator': 'Calculate CGPA using your grading scale.', Notes: 'Manage notes and information extracted from documents.', Database: 'Connect and sync the dashboard with your Supabase project.' })[page]}</p></div>
          {page === 'Overview' && <div className="heading-actions">
            <button className="secondary" onClick={exportData}><ArrowDownToLine size={16}/> Export</button>
            <button className="primary" onClick={() => setModal({ type: 'student' })}><Plus size={17}/> Add student</button>
          </div>}
          {page === 'Students' && !current && <button className="primary" onClick={() => setModal({ type: 'student' })}><Plus size={17}/> Add student</button>}</div>
        {data.source === 'BCA' && page !== 'Overview' && <p className="data-note">BCA workbook data · Marks Summary supplies displayed scores. UE, IA and sheet totals are shown separately. Some totals differ from the summary. Attendance and credits were not supplied.</p>}
        {storageError && <p className="error">Browser storage is unavailable. Changes will last only until this page closes.</p>}
        {page === 'Overview' && <Overview students={data.students} visible={visible} scale={data.scale} listProps={listProps} go={go}/>}
        {page === 'Students' && (current ? <section className="panel padded"><button className="secondary" onClick={() => setProfile(null)}>Back to students</button><h2>{current.name}</h2>
          <div className="details">{[['Roll number', current.id], ['Course', current.course], ['Year', current.year ?? '—'], ['Email', current.email || '—'], ['Status', current.status], ['Average marks', format(studentAverage(current))], ['Attendance', format(attendanceRate(current))], ['CGPA', format(cgpa(current, data.scale), ' / 10')]].map(([k,v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
          <div className="heading-actions"><button className="primary" onClick={() => setModal({ type: 'student', student: current })}><Pencil size={15}/> Edit profile</button><button className="secondary" onClick={() => openMarks(current.id)}><BookOpen size={15}/> View marks</button></div></section> :
          <section className="panel"><div className="panel-head"><div><h2>Student directory</h2><p>{visible.length} students</p></div></div><StudentList students={visible} {...listProps}/></section>)}
        {page === 'Students' && current && ['mark', 'attendance'].map(recordKind => <Records key={recordKind} kind={recordKind} students={[current]}
          onAdd={() => setModal({ type: 'record', kind: recordKind, student: current })}
          onEdit={(student, record) => setModal({ type: 'record', kind: recordKind, student, record })}
          onDelete={(student, record) => removeRecord(recordKind, student, record)}/>)}
        {page === 'Marks & Results' && <MarksResults students={data.students} visible={visible} selectedId={marksStudent}
          onOpen={openMarks} onBack={backToMarks}
          onAdd={student => setModal({ type: 'record', kind: 'mark', student })}
          onEdit={(student, record) => setModal({ type: 'record', kind: 'mark', student, record })}
          onDelete={(student, record) => removeRecord('mark', student, record)}/>}
        {page === 'Attendance' && <Records kind="attendance" students={visible}
          onAdd={() => setModal({ type: 'record', kind: 'attendance' })} onEdit={(student, record) => setModal({ type: 'record', kind: 'attendance', student, record })}
          onDelete={(student, record) => removeRecord('attendance', student, record)}/>}
        {page === 'Database' && <DatabasePanel sync={database} studentCount={data.students.length}/>}
        {page === 'Notes' && <section className="panel"><div className="panel-head"><div><h2>Workspace notes</h2><p>{(data.notes ?? []).length} notes</p></div>
          <button className="primary" onClick={() => setModal({ type: 'note' })}><Plus size={16}/> Add note</button></div>
          <div className="notes-grid">{(data.notes ?? []).map(note => <article className="note-card" key={note.id}>
            <div className="panel-head"><h2>{note.title}</h2><div className="row-actions">
              <button className="icon-btn" aria-label="Edit note" onClick={() => setModal({ type: 'note', note })}><Pencil size={15}/></button>
              <button className="icon-btn" aria-label="Delete note" onClick={() => removeNote(note)}><Trash2 size={15}/></button></div></div>
            <dl>{note.details.map((field, i) => <div key={i}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>
          </article>)}</div>{!(data.notes ?? []).length && <p className="empty">No notes yet. Add one manually or scan a document.</p>}</section>}
        {page === 'CGPA Calculator' && <Calculator students={data.students} scale={data.scale} onScale={scale => setData(d => ({ ...d, scale }))}/>}
      </div>
    </main>
    {modal?.type === 'student' && <Modal title={modal.student ? 'Edit student' : 'Add student'} onClose={close}><StudentForm student={modal.student} initial={modal.initial} students={data.students} onSave={saveStudent} onClose={close}/></Modal>}
    {modal?.type === 'record' && <Modal title={(modal.record ? 'Edit ' : 'Add ') + (modal.kind === 'mark' ? 'marks' : 'attendance')} onClose={close}><RecordForm kind={modal.kind} record={modal.record} initial={modal.initial} selected={modal.selected ?? modal.student?.id} students={data.students} onSave={saveRecord} onClose={close}/></Modal>}
    {modal?.type === 'scan' && <Modal title="Scan a document" onClose={close}><ImageScanner onExtract={handleExtract} onClose={close}/></Modal>}
    {modal?.type === 'note' && <Modal title={modal.note ? 'Edit note' : 'Add note'} onClose={close}><NoteForm note={modal.note} initial={modal.initial} onSave={saveNote} onClose={close}/></Modal>}
    {modal?.type === 'confirm' && <Modal title="Confirm action" onClose={close}><p>{modal.text}</p><div className="actions"><button className="secondary" onClick={close}>Cancel</button><button className="danger" onClick={() => { modal.action(); close(); setNotice('Action completed.') }}>Confirm</button></div></Modal>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}
