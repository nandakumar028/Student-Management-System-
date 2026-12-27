import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownToLine, BookOpen, CalendarDays, Camera, ChevronRight, Database, FileText, GraduationCap, LayoutDashboard, PanelLeft, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import Modal from './components/Modal.jsx'
import StudentForm from './components/StudentForm.jsx'
import RecordForm from './components/RecordForm.jsx'
import StudentList from './components/StudentList.jsx'
import ImageScanner from './components/ImageScanner.jsx'
import NoteForm from './components/NoteForm.jsx'
import Overview from './pages/Overview.jsx'
import Records from './pages/Records.jsx'
import Calculator from './pages/Calculator.jsx'
import MarksResults from './pages/MarksResults.jsx'
import DatabasePanel from './pages/DatabasePanel.jsx'
import { useDatabaseSync } from './hooks/useDatabaseSync.js'
import { blankStudent, attendanceRate, cgpa, defaultScale, format, loadData, makeDemo, studentAverage, uid } from './lib/academic.js'
import { searchAttendance, searchDirectory, searchMarks, searchNotes } from './utils/moduleSearch.js'
import { marksStudentFromHash } from './utils/marksOrder.js'

const bcaFiles = import.meta.glob('./data/bca-students.json', { eager: true, import: 'default' })
const bcaStudents = Object.values(bcaFiles)[0] ?? []

const links = [
  ['Overview', LayoutDashboard], ['Students', Users], ['Marks & Results', BookOpen],
  ['Attendance', CalendarDays], ['CGPA Calculator', Activity], ['Notes', FileText], ['Database', Database],
]

export default function App() {
  const [data, setData] = useState(() => loadData(bcaStudents))
  const database = useDatabaseSync(data, setData)
  const [page, setPage] = useState(() => window.location.hash.startsWith('#/marks') ? 'Marks & Results' : 'Overview')
  const [marksStudent, setMarksStudent] = useState(() => marksStudentFromHash(window.location.hash))
  const [searches, setSearches] = useState({})
  const search = searches[page] ?? ''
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
  const visible = useMemo(() => {
    if (page === 'Marks & Results') return searchMarks(data.students, search)
    if (page === 'Attendance') return searchAttendance(data.students, search)
    return searchDirectory(data.students, search)
  }, [data.students, page, search])
  const notes = useMemo(() => searchNotes(data.notes ?? [], search), [data.notes, search])
  const searchLabels = {
    Overview: 'Search dashboard students', Students: 'Search students',
    'Marks & Results': 'Search roll numbers or subjects', Attendance: 'Search attendance',
    'CGPA Calculator': 'Search students for CGPA', Notes: 'Search notes',
  }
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
    setMarksStudent(null); setPage(next); setMenu(false); setProfile(null)
  }
  function openMarks(id) {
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
  const storageTarget = ['connected', 'saving'].includes(database.phase) ? 'Supabase and this browser' : 'this browser'
  return <div className={'shell ' + (collapsed ? 'collapsed' : '')}>
    {menu && <button className="backdrop" onClick={() => setMenu(false)} aria-label="Close navigation"/>}
    <aside className={'sidebar ' + (menu ? 'open' : '')}><div className="brand"><span><GraduationCap size={22}/></span><div className="brand-text">Academic Hub<small>BCA workspace</small></div></div>
      <div className="nav-label">Workspace</div><nav>{links.map(([name, Icon]) => <button key={name} title={name} aria-label={name} aria-current={page === name ? 'page' : undefined} className={page === name ? 'nav active' : 'nav'} onClick={() => go(name)}><Icon size={18}/><span>{name === 'Overview' ? 'Dashboard' : name}</span></button>)}</nav>
      <div className="side-bottom"><details className="workspace-tools"><summary>Workspace data</summary><div className="data-tools">
        <button className="nav" onClick={exportData}><ArrowDownToLine size={17}/><span>Export records</span></button>
        {bcaStudents.length > 0 && <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Replace records in ' + storageTarget + ' with the imported BCA dataset?', action: () => setData({ students: bcaStudents, scale: defaultScale, source: 'BCA' }) })}><BookOpen size={17}/><span>Load BCA dataset</span></button>}
        <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Replace records in ' + storageTarget + ' with the sample dataset?', action: () => setData({ students: makeDemo(), scale: defaultScale }) })}><Activity size={17}/><span>Restore sample data</span></button>
        <button className="nav" onClick={() => setModal({ type: 'confirm', text: 'Remove all students and their records from ' + storageTarget + '?', action: () => setData(d => ({ ...d, students: [] })) })}><Trash2 size={17}/><span>Clear records</span></button></div>
        </details><div className="workspace-card"><div className="workspace-avatar">AH</div><div className="workspace-text"><b>Academic Hub</b><small>{['connected', 'saving'].includes(database.phase) ? 'Supabase connected' : 'Local workspace'}</small></div></div>
      </div>
    </aside>
    <main><header className="topbar"><div className="crumb">
      <button className="icon-btn sidebar-trigger" onClick={() => { if (window.matchMedia('(max-width: 850px)').matches) setMenu(true); else setCollapsed(v => !v) }} aria-label="Toggle sidebar"><PanelLeft size={19}/></button>
      <i className="header-separator"/><span>Academic Hub</span><ChevronRight size={14}/><b>{page === 'Overview' ? 'Dashboard' : page}</b></div>
      <div className="top-actions"><button className="secondary scan-trigger" onClick={() => setModal({ type: 'scan' })}><Camera size={16}/> Scan image</button></div></header>
      <div className={'content ' + (page === 'Overview' ? 'overview-content' : '')}>
        <div className="page-head"><div><div className="eyebrow">ACADEMIC WORKSPACE</div><h1>{page === 'Marks & Results' && marksStudent ? 'Student marks' : current && page === 'Students' ? 'Student profile' : page === 'Overview' ? 'Dashboard' : page}</h1>
          <p>{({ Overview: 'Monitor student performance and academic activity in one place.', Students: 'Manage student information and profiles.', 'Marks & Results': 'Manage semester-wise subject results.', Attendance: 'Track daily student attendance.', 'CGPA Calculator': 'Calculate CGPA using your grading scale.', Notes: 'Manage notes and information extracted from documents.', Database: 'Connect and sync the dashboard with your Supabase project.' })[page]}</p></div>
          {page === 'Overview' && <div className="heading-actions">
            <button className="secondary" onClick={exportData}><ArrowDownToLine size={16}/> Export</button>
            <button className="primary" onClick={() => setModal({ type: 'student' })}><Plus size={17}/> Add student</button>
          </div>}
          {page === 'Students' && !current && <button className="primary" onClick={() => setModal({ type: 'student' })}><Plus size={17}/> Add student</button>}</div>
        {searchLabels[page] && !(page === 'Students' && current) && <div className="module-search">
          <label className="search"><Search size={16}/><input
            placeholder={searchLabels[page] + '...'} aria-label={searchLabels[page]} value={search}
            onChange={e => { const value = e.target.value; setSearches(previous => ({ ...previous, [page]: value })) }}/></label>
          {search && <button className="secondary" onClick={() => setSearches(previous => ({ ...previous, [page]: '' }))}>Clear</button>}
        </div>}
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
        {page === 'Marks & Results' && <MarksResults students={data.students} visible={visible} selectedId={marksStudent} search={search}
          onOpen={openMarks} onBack={backToMarks}
          onAdd={student => setModal({ type: 'record', kind: 'mark', student })}
          onEdit={(student, record) => setModal({ type: 'record', kind: 'mark', student, record })}
          onDelete={(student, record) => removeRecord('mark', student, record)}/>}
        {page === 'Attendance' && <Records kind="attendance" students={visible}
          onAdd={() => setModal({ type: 'record', kind: 'attendance' })} onEdit={(student, record) => setModal({ type: 'record', kind: 'attendance', student, record })}
          onDelete={(student, record) => removeRecord('attendance', student, record)}/>}
        {page === 'Database' && <DatabasePanel sync={database} studentCount={data.students.length}/>}
        {page === 'Notes' && <section className="panel"><div className="panel-head"><div><h2>Workspace notes</h2><p>{notes.length} notes</p></div>
          <button className="primary" onClick={() => setModal({ type: 'note' })}><Plus size={16}/> Add note</button></div>
          <div className="notes-grid">{notes.map(note => <article className="note-card" key={note.id}>
            <div className="panel-head"><h2>{note.title}</h2><div className="row-actions">
              <button className="icon-btn" aria-label="Edit note" onClick={() => setModal({ type: 'note', note })}><Pencil size={15}/></button>
              <button className="icon-btn" aria-label="Delete note" onClick={() => removeNote(note)}><Trash2 size={15}/></button></div></div>
            <dl>{note.details.map((field, i) => <div key={i}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>
          </article>)}</div>{!notes.length && <p className="empty">{search ? 'No matching notes.' : 'No notes yet. Add one manually or scan a document.'}</p>}</section>}
        {page === 'CGPA Calculator' && <Calculator students={visible} scale={data.scale} onScale={scale => setData(d => ({ ...d, scale }))}/>}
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
