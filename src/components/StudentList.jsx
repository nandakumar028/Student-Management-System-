import { Pencil, Trash2 } from 'lucide-react'
import { attendanceRate, format, studentAverage } from '../lib/academic.js'

export default function StudentList({ students, onOpen, onEdit, onDelete }) {
  return <div className="table-wrap"><table><thead><tr><th>Student</th><th>Roll number</th><th>Course</th><th>Year</th><th>Marks</th><th>Attendance</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>{students.map(s => <tr key={s.id}><td><button className="person" onClick={() => onOpen(s.id)}><span className="avatar">{s.name.split(/\s+/).slice(0,2).map(w => w[0]).join('')}</span><span>{s.name}</span></button></td>
      <td className="muted">{s.id}</td><td>{s.course}</td><td>{s.year ?? '—'}</td><td>{format(studentAverage(s))}</td><td>{format(attendanceRate(s))}</td>
      <td><span className={'badge ' + (s.status === 'Active' ? 'good' : 'neutral')}>{s.status}</span></td>
      <td><div className="row-actions"><button className="icon-btn" aria-label={'Edit ' + s.name} onClick={() => onEdit(s)}><Pencil size={15}/></button><button className="icon-btn" aria-label={'Delete ' + s.name} onClick={() => onDelete(s)}><Trash2 size={15}/></button></div></td></tr>)}
      {!students.length && <tr><td colSpan="8" className="empty">No students found.</td></tr>}</tbody></table></div>
}
