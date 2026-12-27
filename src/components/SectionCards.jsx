import { Activity, BookOpen, CalendarDays, Users } from 'lucide-react'
import { attendanceRate, average, cgpa, format } from '../lib/academic.js'

function Stat({ title, value, note, icon: Icon }) {
  return <article className="stat"><div className="stat-top"><span className="stat-title">{title}</span><span className="metric-icon"><Icon size={18}/></span></div><strong>{value}</strong>
    <div className="stat-foot"><small>{note}</small></div></article>
}
export default function SectionCards({ students, scale }) {
  const marks = students.flatMap(s => s.marks.map(m => m.score).filter(Number.isFinite))
  const attendance = students.map(attendanceRate).filter(v => v !== null)
  const points = students.map(s => cgpa(s, scale)).filter(v => v !== null)
  return <div className="stats">
    <Stat title="Total students" value={students.length} note={new Set(students.map(s => s.course).filter(Boolean)).size + ' courses represented'} icon={Users}/>
    <Stat title="Average marks" value={format(average(marks))} note="Across numeric subject results" icon={BookOpen}/>
    <Stat title="Attendance rate" value={format(average(attendance))} note={attendance.length ? 'Average per student' : 'No attendance recorded'} icon={CalendarDays}/>
    <Stat title="Average CGPA" value={format(average(points), ' / 10')} note={points.length ? 'Credit-weighted per student' : 'Credits or results incomplete'} icon={Activity}/>
  </div>
}
