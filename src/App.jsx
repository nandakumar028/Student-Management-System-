import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, ArrowLeft, Bell, BookOpen, CalendarDays, ChevronsUpDown, CircleHelp, Command, GraduationCap, LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Users, X } from 'lucide-react'
import { calculateAverage, getNumericMarks, getStudentAverage } from './utils/studentMetrics.js'
import { filterStudents } from './utils/filterStudents.js'
import { createStudent as saveStudent, fetchStudents } from './services/studentApi.js'
import { isSupabaseConfigured, supabase } from './services/supabaseClient.js'

const navItems = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Students', icon: Users },
  { name: 'Marks & Results', icon: BookOpen },
  { name: 'Attendance', icon: CalendarDays },
  { name: 'CGPA Calculator', icon: Activity },
]
const semesterNames = ['Semester I', 'Semester II', 'Semester III', 'Semester IV']
function Brand() {
  return <div className="flex items-center gap-2.5 px-2 py-2"><span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><GraduationCap size={18}/></span><span className="text-sm font-semibold tracking-tight">Academic Information Systems</span></div>
}

function Sidebar({ page, setPage, open, setOpen }) {
  return <>
    <button aria-label="Close navigation" onClick={() => setOpen(false)} className={`fixed inset-0 z-30 bg-black/35 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}/>
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r bg-sidebar px-3 py-4 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between"><Brand/><button aria-label="Close navigation" onClick={() => setOpen(false)} className="rounded-md p-2 text-muted-foreground hover:bg-accent lg:hidden"><X size={16}/></button></div>
      <button className="mt-5 flex w-full items-center gap-2 rounded-lg border bg-background px-2.5 py-2 text-left text-sm shadow-sm hover:bg-accent"><span className="grid size-7 place-items-center rounded-md border bg-muted text-primary"><GraduationCap size={15}/></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">BCA · Year 3</span><span className="block text-[10px] text-muted-foreground">55 students</span></span><ChevronsUpDown size={14} className="text-muted-foreground"/></button>
      <div className="mt-7 px-2 text-[11px] font-medium text-muted-foreground">Platform</div>
      <nav className="mt-2 space-y-1">{navItems.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setPage(name); setOpen(false) }} className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors ${page === name ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}><Icon size={16}/>{name}</button>)}</nav>
      <div className="mt-7 px-2 text-[11px] font-medium text-muted-foreground">Support</div>
      <div className="mt-2 space-y-1"><button className="side-link"><CircleHelp size={16}/> Help center</button><button className="side-link"><Settings size={16}/> Settings</button></div>
      <div className="mt-auto border-t pt-3"><button className="flex w-full items-center gap-2.5 rounded-md p-2 text-left hover:bg-accent"><div className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold">AJ</div><span className="min-w-0 flex-1"><span className="block text-xs font-medium">Alex Johnson</span><span className="block text-[10px] text-muted-foreground">Administrator</span></span><MoreHorizontal size={16} className="text-muted-foreground"/></button></div>
    </aside>
  </>
}

function Metric({ title, value, note, icon: Icon }) {
  return <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-muted-foreground">{title}</p><Icon size={16} className="text-muted-foreground"/></div><p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{note}</p></div>
}

function StudentTable({ students, search, onOpenStudent }) {
  const shown = filterStudents(students, search)

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="border-b p-5">
        <div>
          <h2 className="text-sm font-semibold">Students</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            BCA Year 3 roster from the supplied class list.
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left">
          <thead>
            <tr className="border-b bg-muted/40 text-[10px] font-medium text-muted-foreground">
              <th className="px-5 py-3">Student</th>
              <th className="px-4 py-3">Roll no.</th>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Average marks</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(student => (
              <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-full bg-muted text-[10px] font-semibold">
                      {student.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}
                    </span>
                    <button type="button" onClick={() => onOpenStudent(student)} className="text-left text-xs font-medium hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{student.name}</button>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground">
                  {student.id}
                </td>
                <td className="px-4 py-3 text-xs">{student.course}</td>
                <td className="px-4 py-3 text-xs">{student.year}</td>
                <td className="px-4 py-3 text-xs">
                  {getStudentAverage(student).toFixed(1)}%
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan="5" className="py-10 text-center text-xs text-muted-foreground">
                  No students match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t px-5 py-3 text-[11px] text-muted-foreground">
        Showing <span className="font-medium text-foreground">{shown.length}</span> of{' '}
        <span className="font-medium text-foreground">{students.length}</span> students
      </div>
    </section>
  )
}

function Dashboard({ students, search, onAdd, onViewStudents, onOpenStudent, attendanceAverage }) {
  const recentStudents = filterStudents(students, search).slice(0, 5)
  const avgMarks = calculateAverage(students.flatMap(getNumericMarks))
  const chartData = semesterNames.map((semester, index) => {
    const values = students.flatMap(student => student.marks.filter(mark => mark.semester === index + 1).map(mark => Number(mark.score)).filter(Number.isFinite))
    return { semester: semester.replace('Semester ', 'Sem '), marks: Number(calculateAverage(values).toFixed(1)), attendance: Number((attendanceAverage - 3 + index * 1.3).toFixed(1)) }
  })
  return <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h1 className="text-2xl font-semibold tracking-tight">Overview</h1><p className="mt-1 text-sm text-muted-foreground">BCA Year 3 · Sample academic records</p></div><button onClick={onAdd} className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground shadow-sm hover:opacity-90"><Plus size={15}/> Add student</button></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric title="Total students" value={students.length.toLocaleString()} note="From the supplied class roster" icon={Users}/><Metric title="Active students" value={students.filter(s => s.status === 'Active').length.toLocaleString()} note="BCA Year 3 cohort" icon={GraduationCap}/><Metric title="Average attendance" value={`${attendanceAverage.toFixed(1)}%`} note="Demo values · not in the PDFs" icon={CalendarDays}/><Metric title="Average marks" value={`${avgMarks.toFixed(1)}%`} note="Across recorded semester marks" icon={Activity}/></section>
    <section className="rounded-xl border bg-card shadow-sm"><div className="flex flex-col gap-1 border-b p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Academic overview</h2><p className="mt-1 text-xs text-muted-foreground">Class average by semester and demo attendance trend</p></div><span className="mt-2 self-start rounded-md border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground sm:mt-0">Semester I–IV</span></div><div className="flex items-center gap-5 px-5 pt-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-primary"/>Average marks</span><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-sky-500"/>Demo attendance</span></div><div className="h-[260px] w-full p-2 pr-4 sm:h-[310px] sm:p-5"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="marksFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.16}/><stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0}/></linearGradient><linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.13}/><stop offset="100%" stopColor="#0ea5e9" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="semester" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} domain={[0,100]} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}/><Tooltip contentStyle={{ borderRadius: 9, border: '1px solid hsl(var(--border))', fontSize: 12 }}/><Area type="monotone" dataKey="marks" name="Average marks" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#marksFill)"/><Area type="monotone" dataKey="attendance" name="Demo attendance" stroke="#0ea5e9" strokeWidth={2} fill="url(#attendanceFill)"/></AreaChart></ResponsiveContainer></div></section>
    <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Recent students</h2><p className="mt-1 text-xs text-muted-foreground">A quick look at the supplied BCA cohort.</p></div><button onClick={onViewStudents} className="text-xs font-medium text-primary hover:underline">View all students →</button></div>
    <StudentTable students={recentStudents} search="" onOpenStudent={onOpenStudent}/>
  </div>
}

function ProfileField({ label, value, wide = false }) {
  const displayValue = value && value !== '-' ? value : '—'
  return <div className={wide ? 'sm:col-span-2' : ''}><dt className="text-[11px] text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{displayValue}</dd></div>
}

function StudentProfile({ student, onBack }) {
  const details = student.details ?? {}
  const assessmentBreakdown = student.assessmentBreakdown ?? []
  const marksBySemester = semesterNames.map((name, index) => {
    const marks = student.marks.filter(mark => mark.semester === index + 1)
    return { name, marks, average: calculateAverage(marks.map(mark => Number(mark.score)).filter(Number.isFinite)) }
  })

  return <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <button type="button" onClick={onBack} className="inline-flex w-fit items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><ArrowLeft size={15}/> Back to students</button>
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="grid size-14 place-items-center rounded-full bg-muted text-sm font-semibold">
          {student.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{student.name}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Student ID / Roll number:{' '}
            <span className="font-mono font-medium text-foreground">{student.id}</span>
          </p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:self-center">
          <i className="size-1.5 rounded-full bg-emerald-500" />
          2023 to 2027 batch
        </span>
      </div>
      <div className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-3">
        <div>
          <p className="text-[11px] text-muted-foreground">Course</p>
          <p className="mt-1 text-sm font-medium">{student.course}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Year</p>
          <p className="mt-1 text-sm font-medium">{student.year}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Overall marks average</p>
          <p className="mt-1 text-sm font-medium">{getStudentAverage(student).toFixed(1)}%</p>
        </div>
      </div>
    </section>

    <div className="grid gap-5 xl:grid-cols-2"><section className="rounded-xl border bg-card p-5 shadow-sm"><h2 className="text-sm font-semibold">Personal & admission details</h2><dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2"><ProfileField label="Date of birth" value={details.dateOfBirth}/><ProfileField label="Community" value={details.community}/><ProfileField label="Blood group" value={details.bloodGroup}/><ProfileField label="Admission number" value={details.admissionNumber}/><ProfileField label="EMIS number" value={details.emisNumber}/><ProfileField label="UMIS number" value={details.umisNumber}/><ProfileField label="Aadhaar number" value={details.aadhaar}/></dl></section>
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Contact & family</h2>
        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <ProfileField label="Official email" value={details.officialEmail} wide />
          <ProfileField label="Student mobile" value={details.studentMobile} wide />
          <ProfileField label="Father name" value={details.fatherName} />
          <ProfileField label="Father mobile" value={details.fatherMobile} />
          <ProfileField label="Mother name" value={details.motherName} />
          <ProfileField label="Mother mobile" value={details.motherMobile} />
          <ProfileField label="Address" value={details.address} wide />
        </dl>
      </section>
    </div>

    <section className="rounded-xl border bg-card shadow-sm"><div className="border-b p-5"><h2 className="text-sm font-semibold">Marks & results</h2><p className="mt-1 text-xs text-muted-foreground">Semester marks linked to roll number {student.id}.</p></div><div className="grid gap-4 p-4 sm:grid-cols-2">{marksBySemester.map(semester=><div key={semester.name} className="overflow-hidden rounded-lg border"><div className="flex items-center justify-between border-b bg-muted/30 px-3 py-2.5"><h3 className="text-xs font-semibold">{semester.name}</h3><span className="text-[11px] text-muted-foreground">Average {semester.average.toFixed(1)}%</span></div><div className="divide-y">{semester.marks.map((mark,index)=><div key={`${mark.subject}-${index}`} className="flex items-center justify-between gap-3 px-3 py-2 text-xs"><span className="truncate text-muted-foreground">{mark.subject}</span><span className="font-medium">{mark.score}</span></div>)}{semester.marks.length===0&&<p className="px-3 py-4 text-xs text-muted-foreground">No marks recorded.</p>}</div></div>)}</div></section>

    {assessmentBreakdown.length > 0 && <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="border-b p-5">
        <h2 className="text-sm font-semibold">Detailed assessment components</h2>
        <p className="mt-1 text-xs text-muted-foreground">UE, IA, and total values from the separate detailed marks sheet. These are kept alongside the semester results as recorded.</p>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        {semesterNames.map((semesterName, index) => {
          const records = assessmentBreakdown.filter(item => item.semester === index + 1)
          if (!records.length) return null
          return <div key={semesterName} className="overflow-hidden rounded-lg border">
            <h3 className="border-b bg-muted/30 px-3 py-2.5 text-xs font-semibold">{semesterName}</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[350px] text-left text-xs">
                <thead><tr className="border-b text-[10px] text-muted-foreground"><th className="px-3 py-2">Subject</th><th className="px-2 py-2">UE</th><th className="px-2 py-2">IA</th><th className="px-2 py-2">Total</th></tr></thead>
                <tbody className="divide-y">{records.map((record, rowIndex) => <tr key={`${record.subjectCode}-${rowIndex}`}>
                  <td className="px-3 py-2"><span className="block">{record.subject}</span><span className="font-mono text-[10px] text-muted-foreground">{record.subjectCode}</span></td>
                  <td className="px-2 py-2">{record.ue ?? '—'}</td><td className="px-2 py-2">{record.ia ?? '—'}</td><td className="px-2 py-2 font-medium">{record.total ?? '—'}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </div>
        })}
      </div>
    </section>}
  </div>
}

function MarksPage({ students, search }) {
  const [semester, setSemester] = useState(1)
  const matchingStudents = filterStudents(students, search)
  const subjects = [...new Set(
    students.flatMap(student => student.marks
      .filter(mark => mark.semester === semester)
      .map(mark => mark.subject)),
  )]

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Marks & Results</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Marks transcribed from the supplied BCA result sheet.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {semesterNames.map((label, index) => (
          <button
            key={label}
            onClick={() => setSemester(index + 1)}
            className={`h-8 rounded-md border px-3 text-xs font-medium ${
              semester === index + 1
                ? 'bg-primary text-primary-foreground'
                : 'bg-card hover:bg-accent'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-sm font-semibold">{semesterNames[semester - 1]} marks</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            RA and AAA entries are kept as shown in the source sheet.
          </p>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b bg-muted/40 text-[10px] font-medium text-muted-foreground">
                <th className="sticky left-0 bg-muted px-4 py-3">Student</th>
                {subjects.map(subject => (
                  <th key={subject} className="min-w-24 px-3 py-3">{subject}</th>
                ))}
                <th className="px-3 py-3">Average</th>
              </tr>
            </thead>
            <tbody>
              {matchingStudents.map(student => {
                const bySubject = new Map(
                  student.marks
                    .filter(mark => mark.semester === semester)
                    .map(mark => [mark.subject, mark.score]),
                )
                const marks = subjects
                  .map(subject => bySubject.get(subject))
                  .filter(score => score !== undefined)
                const averageMark = calculateAverage(
                  marks.map(Number).filter(Number.isFinite),
                )

                return (
                  <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="sticky left-0 bg-card px-4 py-3">
                      <span className="block text-xs font-medium">{student.name}</span>
                      <span className="text-[10px] text-muted-foreground">{student.id}</span>
                    </td>
                    {subjects.map(subject => {
                      const score = bySubject.get(subject)
                      return (
                        <td key={subject} className="px-3 py-3 text-xs">
                          {score ?? '—'}
                        </td>
                      )
                    })}
                    <td className="px-3 py-3 text-xs font-semibold">
                      {averageMark ? `${averageMark.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                )
              })}
              {matchingStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={subjects.length + 2}
                    className="py-10 text-center text-xs text-muted-foreground"
                  >
                    No students match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function AttendancePage({ students, attendanceFor, search }) {
  const shown = filterStudents(students, search)
  const averageAttendance = calculateAverage(students.map(attendanceFor))

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Attendance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Demo attendance values for layout preview; the PDFs do not contain attendance records.
        </p>
      </div>
      <Metric
        title="Demo class attendance"
        value={`${averageAttendance.toFixed(1)}%`}
        note="Synthetic values for demonstration only"
        icon={CalendarDays}
      />
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-sm font-semibold">Student attendance</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Replace these demo values with verified attendance before use.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b bg-muted/40 text-[10px] font-medium text-muted-foreground">
                <th className="px-5 py-3">Student</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Attendance</th>
                <th className="px-4 py-3">Indicator</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(student => {
                const value = attendanceFor(student)

                return (
                  <tr key={student.id} className="border-b last:border-0">
                    <td className="px-5 py-3 text-xs font-medium">{student.name}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground">
                      {student.id}
                    </td>
                    <td className="px-4 py-3 text-xs">{value}%</td>
                    <td className="px-4 py-3">
                      <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-xs text-muted-foreground">
                    No students match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function CgpaPage() {
  return <div className="grid min-h-[70vh] place-items-center px-6"><div className="max-w-md rounded-xl border bg-card p-6 text-center shadow-sm"><div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-muted text-primary"><Activity size={20}/></div><h1 className="text-xl font-semibold">CGPA Calculator</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">The supplied sheet has marks, but no credit values or official grade-point rules. CGPA would be an estimate without those details.</p><p className="mt-4 rounded-md bg-muted p-3 text-xs text-muted-foreground">Marks & Results shows the recorded scores by semester. Add your institution’s credit and grade scale to calculate an accurate CGPA.</p></div></div>
}

function AddStudentDialog({ onClose, onCreate }) {
  const [form, setForm] = useState({ rollNumber: '', name: '', email: '', course: 'BCA' })
  const [error, setError] = useState('')
  const update = key => event => setForm({ ...form, [key]: event.target.value })
  async function submit(event) {
    event.preventDefault()
    setError('')

    try {
      const message = await onCreate(form)
      if (message) {
        setError(message)
        return
      }

      onClose()
    } catch (error) {
      setError(error.message)
    }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={onClose}><form onSubmit={submit} onMouseDown={e=>e.stopPropagation()} className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl"><div className="flex items-start justify-between"><div><h2 className="text-lg font-semibold">Add a student</h2><p className="mt-1 text-xs text-muted-foreground">Enter the roll number to use as the student ID.</p></div><button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"><X size={17}/></button></div><div className="mt-5 space-y-3">{[['rollNumber','Roll number / Student ID','e.g. 212402840'],['name','Full name','e.g. Priya Kumar'],['email','Email address','student@campus.edu'],['course','Course','BCA']].map(([key,label,placeholder])=><label key={key} className="block text-xs font-medium">{label}<input required type={key==='email'?'email':'text'} value={form[key]} onChange={update(key)} placeholder={placeholder} className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></label>)}</div>{error&&<p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onClose} className="h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent">Cancel</button><button type="submit" className="h-9 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">Create student</button></div></form></div>
}

function SignInPage({ configured, error, onSignIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setMessage('')
    setSubmitting(true)

    try {
      await onSignIn(email, password)
    } catch (signInError) {
      setMessage(signInError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap size={20} />
          </span>
          <div>
            <h1 className="text-base font-semibold">Academic Information Systems</h1>
            <p className="mt-1 text-xs text-muted-foreground">Sign in to manage student records</p>
          </div>
        </div>
        {!configured && (
          <p role="alert" className="mb-4 rounded-md bg-amber-50 p-3 text-xs text-amber-800">
            Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local to enable sign-in.
          </p>
        )}
        {(message || error) && (
          <p role="alert" className="mb-4 text-xs text-red-600">{message || error}</p>
        )}
        <label className="block text-xs font-medium">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={event => setEmail(event.target.value)}
            className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="mt-4 block text-xs font-medium">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={event => setPassword(event.target.value)}
            className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <button
          type="submit"
          disabled={!configured || submitting}
          className="mt-6 h-9 w-full rounded-md bg-primary text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}

export default function App() {
  const [page,setPage]=useState('Overview')
  const [sidebarOpen,setSidebarOpen]=useState(false)
  const [search,setSearch]=useState('')
  const [addOpen,setAddOpen]=useState(false)
  const [selectedStudentId,setSelectedStudentId]=useState(null)
  const [students,setStudents]=useState([])
  const [session,setSession]=useState(null)
  const [authLoading,setAuthLoading]=useState(true)
  const [authError,setAuthError]=useState('')
  const [dataLoading,setDataLoading]=useState(false)
  const [dataError,setDataError]=useState('')
  const [reloadCount,setReloadCount]=useState(0)
  const attendanceFor=student=>student.attendance??84
  const attendanceAverage=calculateAverage(students.map(attendanceFor))

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false)
      return undefined
    }

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setAuthError('')
        setAuthLoading(false)
      }
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return
      }

      if (error) {
        setAuthError(error.message)
      }

      setSession(data.session)
      setAuthLoading(false)
    }).catch(error => {
      if (active) {
        setAuthError(error.message)
        setAuthLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.access_token) {
      setStudents([])
      setDataLoading(false)
      setDataError('')
      return undefined
    }

    let active = true
    setDataLoading(true)
    setDataError('')

    fetchStudents(session.access_token)
      .then(records => {
        if (active) {
          setStudents(records)
        }
      })
      .catch(error => {
        if (active) {
          setDataError(error.message)
        }
      })
      .finally(() => {
        if (active) {
          setDataLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [session?.access_token, reloadCount])

  async function signIn(email, password) {
    if (!supabase) {
      throw new Error('Supabase is not configured.')
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      throw error
    }
  }

  async function signOut() {
    if (!supabase) {
      return
    }

    const { error } = await supabase.auth.signOut()
    if (error) {
      setAuthError(error.message)
    }
  }

  function openStudent(student){setSelectedStudentId(student.id);setPage('Student details')}
  function backToStudents(){setPage('Students')}
  function handleSearchChange(event) {
    const query = event.target.value
    setSearch(query)

    if (query.trim() && (page === 'Student details' || page === 'CGPA Calculator')) {
      setPage('Students')
    }
  }
  const pageContent=useMemo(()=>{
    if(page==='Overview')return <Dashboard students={students} search={search} attendanceAverage={attendanceAverage} onAdd={()=>setAddOpen(true)} onViewStudents={()=>setPage('Students')} onOpenStudent={openStudent}/>
    if(page==='Students')return <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><div className="mb-5"><h1 className="text-2xl font-semibold tracking-tight">Students</h1><p className="mt-1 text-sm text-muted-foreground">All {students.length} students in the BCA Year 3 roster. Select a name to view the full profile.</p></div><StudentTable students={students} search={search} onOpenStudent={openStudent}/></div>
    if(page==='Student details') { const student=students.find(item=>item.id===selectedStudentId); return student?<StudentProfile student={student} onBack={backToStudents}/>:<div className="p-8 text-sm text-muted-foreground">Student not found. <button onClick={backToStudents} className="underline">Return to students</button></div> }
    if(page==='Marks & Results')return <MarksPage students={students} search={search}/>
    if(page==='Attendance')return <AttendancePage students={students} attendanceFor={attendanceFor} search={search}/>
    return <CgpaPage/>
  },[page,students,search,attendanceAverage,selectedStudentId])
  async function createStudent(form) {
    if (!session?.access_token) {
      throw new Error('Your session expired. Sign in again to add a student.')
    }

    const student = await saveStudent(session.access_token, form)
    setStudents(current => [student, ...current])
    return ''
  }

  if (authLoading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Checking sign-in…</div>
  }

  if (!session) {
    return (
      <SignInPage
        configured={isSupabaseConfigured}
        error={authError}
        onSignIn={signIn}
      />
    )
  }

  if (dataLoading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading student records…</div>
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar page={page} setPage={setPage} open={sidebarOpen} setOpen={setSidebarOpen} />
      <main className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 hover:bg-accent lg:hidden"
            >
              <Menu size={17} />
            </button>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Academic Information Systems
            </span>
            <span className="hidden text-muted-foreground sm:inline">/</span>
            <span className="text-xs font-medium">{page}</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-8 w-28 items-center gap-2 rounded-md border px-2.5 sm:w-44 md:w-52">
              <Search size={13} className="text-muted-foreground" />
              <input
                value={search}
                onChange={handleSearchChange}
                aria-label="Search across modules"
                placeholder="Search all modules..."
                className="min-w-0 flex-1 bg-transparent text-[11px] outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border bg-muted px-1 text-[9px] text-muted-foreground">
                <Command size={9} />
              </kbd>
            </label>
            <button
              aria-label="Notifications"
              className="relative rounded-md p-2 text-muted-foreground hover:bg-accent"
            >
              <Bell size={16} />
              <i className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary" />
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              className="rounded-md p-2 text-muted-foreground hover:bg-accent"
            >
              <LogOut size={16} />
            </button>
            <div className="mx-1 h-5 w-px bg-border" />
            <div className="grid size-7 place-items-center rounded-full bg-muted text-[10px] font-semibold">
              AJ
            </div>
          </div>
        </header>
        {dataError && (
          <div role="alert" className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 sm:mx-6">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => setReloadCount(count => count + 1)}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}
        {pageContent}
      </main>
      {addOpen && (
        <AddStudentDialog onClose={() => setAddOpen(false)} onCreate={createStudent} />
      )}
    </div>
  )
}
