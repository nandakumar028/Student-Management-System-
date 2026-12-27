import { Pencil, Plus, Trash2 } from 'lucide-react'
import { attendancePhotoUrl } from '../utils/attendancePhoto.js'

export default function Records({ kind, students, onAdd, onEdit, onDelete }) {
  const isMark = kind === 'mark'
  const rows = students.flatMap(s => (isMark ? s.marks : s.attendance).map(record => ({ student: s, record })))
  return <section className="panel"><div className="panel-head"><div><h2>{isMark ? 'Subject results' : 'Attendance records'}</h2><p>{rows.length} records</p></div><button className="primary" onClick={onAdd} disabled={!students.length}><Plus size={16}/> Add record</button></div>
    <div className="table-wrap"><table><thead><tr><th>Student</th>{isMark ? <><th>Subject</th><th>Semester</th><th>Marks</th><th>Credits</th><th>UE</th><th>IA</th><th>Sheet total</th></> : <><th>Date</th><th>Attendance</th></>}<th>Actions</th></tr></thead>
      <tbody>{rows.map(({ student, record }) => <tr key={student.id + record.id}><td>{student.name}<small className="sub">{student.id}</small></td>
        {isMark ? <><td>{record.subject}</td><td>{record.semester}</td><td>{Number.isFinite(record.score) ? record.score + '%' : record.result || '—'}</td><td>{record.credits ?? '—'}</td><td>{record.ue ?? '—'}</td><td>{record.ia ?? '—'}</td><td>{record.total ?? '—'}</td></> : <><td>{record.date}</td><td><span className={'badge ' + (record.present ? 'good' : 'bad')}>{record.present ? 'Present' : 'Absent'}</span></td></>}
        <td><div className="row-actions">{!isMark && record.hasPhoto && <a className="secondary" href={attendancePhotoUrl(student.id, record.id)} target="_blank" rel="noreferrer">Photo</a>}<button className="icon-btn" aria-label="Edit record" onClick={() => onEdit(student, record)}><Pencil size={15}/></button><button className="icon-btn" aria-label="Delete record" onClick={() => onDelete(student, record)}><Trash2 size={15}/></button></div></td></tr>)}
        {!rows.length && <tr><td className="empty" colSpan="6">No records found.</td></tr>}</tbody></table></div>
  </section>
}
