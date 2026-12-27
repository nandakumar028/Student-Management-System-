import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { average, format, studentAverage } from '../lib/academic.js'
import { matchesMark } from '../utils/moduleSearch.js'
import { marksBySemester, sortByRoll } from '../utils/marksOrder.js'

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const semesterLabel = n => 'Semester ' + (roman[Number(n) - 1] ?? n)

export default function MarksResults({ students, visible, selectedId, search = '', onOpen, onBack, onAdd, onEdit, onDelete }) {
  const ordered = sortByRoll(students)
  const selected = ordered.find(s => s.id === selectedId)
  if (selectedId && !selected) return <section className="panel padded">
    <button className="secondary" onClick={onBack}><ArrowLeft size={16}/> Back to roll list</button>
    <p className="empty">Student not found.</p>
  </section>

  if (!selected) return <section className="panel">
    <div className="panel-head"><div><h2>Results by roll number</h2><p>{visible.length} students ? Select a student to view all semester marks.</p></div></div>
    <div className="table-wrap"><table><thead><tr><th>Roll number</th><th>Student</th><th>Course</th><th>Semesters</th><th>Results</th><th>Average</th><th></th></tr></thead>
      <tbody>{sortByRoll(visible).map(s => <tr key={s.id}>
        <td className="roll-number">{s.id}</td><td><button className="person" onClick={() => onOpen(s.id)}>{s.name}</button></td>
        <td>{s.course}</td><td>{marksBySemester(s.marks).length}</td><td>{s.marks.length}</td><td>{format(studentAverage(s))}</td>
        <td><button className="secondary" onClick={() => onOpen(s.id)}>View marks <ChevronRight size={15}/></button></td>
      </tr>)}
      {!visible.length && <tr><td colSpan="7" className="empty">No matching students.</td></tr>}</tbody>
    </table></div>
  </section>

  const index = ordered.findIndex(s => s.id === selected.id)
  const selectedMatches = search.trim() && ![selected.id, selected.name, selected.course, selected.year, selected.status]
    .some(value => String(value ?? '').toLowerCase().includes(search.trim().toLowerCase()))
  const groups = marksBySemester(selectedMatches ? selected.marks.filter(mark => matchesMark(mark, search)) : selected.marks)
  return <div className="marks-detail">
    <div className="marks-navigation">
      <button className="secondary" onClick={onBack}><ArrowLeft size={16}/> Roll list</button>
      <div className="row-actions">
        <button className="secondary" disabled={index === 0} onClick={() => onOpen(ordered[index - 1].id)}><ChevronLeft size={16}/> Previous</button>
        <button className="secondary" disabled={index === ordered.length - 1} onClick={() => onOpen(ordered[index + 1].id)}>Next <ChevronRight size={16}/></button>
      </div>
    </div>
    <section className="panel padded marks-student-head">
      <div><div className="eyebrow">STUDENT RESULT</div><h2>{selected.name}</h2>
        <p className="muted">Roll number {selected.id} ? {selected.course}</p></div>
      <div className="marks-summary"><small>Overall numeric average</small><strong>{format(studentAverage(selected))}</strong></div>
      <button className="primary" onClick={() => onAdd(selected)}><Plus size={16}/> Add marks</button>
    </section>
    {groups.map(([semester, marks]) => <section className="panel" key={semester}>
      <div className="panel-head"><div><h2>{semesterLabel(semester)}</h2>
        <p>{marks.length} subjects ? Numeric average {format(average(marks.map(m => m.score).filter(Number.isFinite)))}</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>No.</th><th>Subject</th><th>Marks / result</th><th>UE</th><th>IA</th><th>Sheet total</th><th>Credits</th><th>Actions</th></tr></thead>
        <tbody>{marks.map((mark, i) => <tr key={mark.id}>
          <td className="muted">{i + 1}</td><td className="subject-name">{mark.subject}</td>
          <td>{Number.isFinite(mark.score) ? mark.score + '%' : mark.result || '?'}</td>
          <td>{mark.ue ?? '?'}</td><td>{mark.ia ?? '?'}</td><td>{mark.total ?? '?'}</td><td>{mark.credits ?? '?'}</td>
          <td><div className="row-actions">
            <button className="icon-btn" aria-label={'Edit ' + mark.subject} onClick={() => onEdit(selected, mark)}><Pencil size={15}/></button>
            <button className="icon-btn" aria-label={'Delete ' + mark.subject} onClick={() => onDelete(selected, mark)}><Trash2 size={15}/></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>
    </section>)}
    {!groups.length && <section className="panel empty">No marks recorded for this student.</section>}
  </div>
}
