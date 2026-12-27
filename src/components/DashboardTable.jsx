import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { sortByRoll } from '../utils/marksOrder.js'
import StudentList from './StudentList.jsx'

const PAGE_SIZE = 8

export default function DashboardTable({ students, listProps, go }) {
  const [page, setPage] = useState(0)
  const [order, setOrder] = useState('asc')
  const sorted = sortByRoll(students)
  if (order === 'desc') sorted.reverse()
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const start = current * PAGE_SIZE
  return <section className="panel dashboard-table">
    <div className="dashboard-table-head">
      <div><h2>Student directory</h2><p>Browse academic records by roll number</p></div>
      <label className="sort-control">Roll number
        <select value={order} onChange={e => { setOrder(e.target.value); setPage(0) }}>
          <option value="asc">Ascending</option><option value="desc">Descending</option>
        </select>
      </label>
    </div>
    <div className="dashboard-tabs">
      <div className="segmented" aria-label="Academic views">
        <button className="selected" aria-current="page">Students</button>
        <button onClick={() => go('Marks & Results')}>Marks</button>
        <button onClick={() => go('Attendance')}>Attendance</button>
      </div>
      <button className="secondary" onClick={() => go('Students')}>Full directory <ChevronRight size={15}/></button>
    </div>
    <StudentList students={sorted.slice(start, start + PAGE_SIZE)} {...listProps}/>
    <div className="table-pagination">
      <span>{sorted.length ? start + 1 : 0}–{Math.min(start + PAGE_SIZE, sorted.length)} of {sorted.length} students</span>
      <div className="row-actions">
        <button className="secondary" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft size={15}/> Previous</button>
        <button className="secondary" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Next <ChevronRight size={15}/></button>
      </div>
    </div>
  </section>
}
