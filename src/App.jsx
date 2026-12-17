import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, Bell, BookOpen, CalendarDays, ChevronDown, ChevronsUpDown, CircleHelp, Command, GraduationCap, LayoutDashboard, Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Users, X } from 'lucide-react'

const navItems = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Students', icon: Users },
  { name: 'Marks & Results', icon: BookOpen },
  { name: 'Attendance', icon: CalendarDays },
  { name: 'CGPA Calculator', icon: Activity },
]
const initialStudents = [
  { id: 'STU-2024-0182', name: 'Aarav Sharma', initials: 'AS', course: 'Computer Science', year: 'Year 2', status: 'Active' },
  { id: 'STU-2024-0167', name: 'Ananya Iyer', initials: 'AI', course: 'Business Admin', year: 'Year 3', status: 'Active' },
  { id: 'STU-2024-0143', name: 'Rohan Mehta', initials: 'RM', course: 'Mechanical Eng.', year: 'Year 1', status: 'Active' },
  { id: 'STU-2024-0129', name: 'Diya Patel', initials: 'DP', course: 'Psychology', year: 'Year 2', status: 'On leave' },
  { id: 'STU-2024-0108', name: 'Kabir Nair', initials: 'KN', course: 'Computer Science', year: 'Year 4', status: 'Active' },
  { id: 'STU-2024-0102', name: 'Meera Rao', initials: 'MR', course: 'Economics', year: 'Year 1', status: 'Active' },
]
const chartData = [
  { month: 'Jan', attendance: 72, enrollment: 68 }, { month: 'Feb', attendance: 78, enrollment: 73 },
  { month: 'Mar', attendance: 74, enrollment: 77 }, { month: 'Apr', attendance: 83, enrollment: 80 },
  { month: 'May', attendance: 79, enrollment: 85 }, { month: 'Jun', attendance: 88, enrollment: 87 },
  { month: 'Jul', attendance: 84, enrollment: 91 }, { month: 'Aug', attendance: 92, enrollment: 94 },
  { month: 'Sep', attendance: 89, enrollment: 97 }, { month: 'Oct', attendance: 95, enrollment: 100 },
  { month: 'Nov', attendance: 91, enrollment: 103 }, { month: 'Dec', attendance: 96, enrollment: 108 },
]

function Brand() {
  return <div className="flex items-center gap-2.5 px-2 py-2"><span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><GraduationCap size={18}/></span><span className="text-sm font-semibold tracking-tight">Campusly</span></div>
}

function Sidebar({ page, setPage, open, setOpen }) {
  useEffect(() => {
    if (!open) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open, setOpen])

  return <>
    <button
      type="button"
      aria-label="Close navigation"
      onClick={() => setOpen(false)}
      className={`fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-[1px] transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    />
    <aside
      aria-label="Primary navigation"
      className={`fixed inset-y-0 left-0 z-40 flex h-[100dvh] w-[260px] max-w-[85vw] flex-col overflow-y-auto overscroll-contain border-r border-border bg-sidebar px-3 py-4 shadow-xl transition-transform lg:translate-x-0 lg:shadow-none ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between"><Brand/><button aria-label="Close navigation" onClick={() => setOpen(false)} className="rounded-md p-2 text-muted-foreground hover:bg-accent lg:hidden"><X size={16}/></button></div>
      <button className="mt-5 flex w-full items-center gap-2 rounded-lg border bg-background px-2.5 py-2 text-left text-sm shadow-sm hover:bg-accent"><span className="grid size-7 place-items-center rounded-md border bg-muted text-primary"><GraduationCap size={15}/></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">Campusly University</span><span className="block text-[10px] text-muted-foreground">Administrator</span></span><ChevronsUpDown size={14} className="text-muted-foreground"/></button>
      <div className="mt-7 px-2 text-[11px] font-medium text-muted-foreground">Platform</div>
      <nav className="mt-2 space-y-1">{navItems.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setPage(name); setOpen(false) }} className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors ${page === name ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}><Icon size={16}/>{name}</button>)}</nav>
      <div className="mt-7 px-2 text-[11px] font-medium text-muted-foreground">Support</div>
      <div className="mt-2 space-y-1"><button className="side-link"><CircleHelp size={16}/> Help center</button><button className="side-link"><Settings size={16}/> Settings</button></div>
      <div className="mt-auto border-t pt-3"><button className="flex w-full items-center gap-2.5 rounded-md p-2 text-left hover:bg-accent"><div className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold">AJ</div><span className="min-w-0 flex-1"><span className="block text-xs font-medium">Alex Johnson</span><span className="block text-[10px] text-muted-foreground">alex@campusly.edu</span></span><MoreHorizontal size={16} className="text-muted-foreground"/></button></div>
    </aside>
  </>
}

function Metric({ title, value, note, icon: Icon }) {
  return <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-muted-foreground">{title}</p><Icon size={16} className="text-muted-foreground"/></div><p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{note}</p></div>
}

function Dashboard({ students, onAdd, search, setSearch, query }) {
  const shownStudents = students.filter((student) => `${student.name} ${student.id} ${student.course} ${student.year}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h1 className="text-2xl font-semibold tracking-tight">Overview</h1><p className="mt-1 text-sm text-muted-foreground">Here’s an overview of your campus this year.</p></div><button onClick={onAdd} className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground shadow-sm hover:opacity-90"><Plus size={15}/> Add student</button></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric title="Total students" value="2,840" note="+12.8% from last year" icon={Users}/><Metric title="Active students" value="2,612" note="92% of total enrollment" icon={GraduationCap}/><Metric title="Average attendance" value="92.4%" note="+3.1% from last month" icon={CalendarDays}/><Metric title="Average CGPA" value="3.62" note="+0.4% from last semester" icon={Activity}/></section>
    <section className="rounded-xl border bg-card shadow-sm"><div className="flex flex-col gap-1 border-b p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Student overview</h2><p className="mt-1 text-xs text-muted-foreground">Enrollment and attendance trends throughout the year</p></div><button className="mt-2 inline-flex h-8 items-center gap-2 self-start rounded-md border px-3 text-xs font-medium hover:bg-accent sm:mt-0 sm:self-auto">This year <ChevronDown size={14}/></button></div><div className="flex items-center gap-5 px-5 pt-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-primary"/>Attendance</span><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-sky-500"/>Enrollment index</span></div><div className="h-[260px] w-full p-2 pr-4 sm:h-[310px] sm:p-5"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}><defs><linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/><stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0}/></linearGradient><linearGradient id="enrollmentFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.13}/><stop offset="100%" stopColor="#0ea5e9" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} ticks={[60,70,80,90,100,110]}/><Tooltip contentStyle={{ borderRadius: 9, border: '1px solid hsl(var(--border))', fontSize: 12 }}/><Area type="monotone" dataKey="attendance" name="Attendance" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#attendanceFill)"/><Area type="monotone" dataKey="enrollment" name="Enrollment index" stroke="#0ea5e9" strokeWidth={2} fill="url(#enrollmentFill)"/></AreaChart></ResponsiveContainer></div></section>
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm"><div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Students</h2><p className="mt-1 text-xs text-muted-foreground">Manage your student records.</p></div><label className="flex h-8 w-full items-center gap-2 rounded-md border px-2.5 sm:w-56"><Search size={14} className="text-muted-foreground"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter students..." className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"/></label></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="border-b bg-muted/40 text-[10px] font-medium text-muted-foreground"><th className="px-5 py-3">Name</th><th className="px-4 py-3">Student ID</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Year</th><th className="px-4 py-3">Status</th><th className="w-10 px-3 py-3"/></tr></thead><tbody>{shownStudents.map(student => <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30"><td className="px-5 py-3"><div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-muted text-[10px] font-semibold">{student.initials}</span><span className="text-xs font-medium">{student.name}</span></div></td><td className="px-4 py-3 font-mono text-[10px] text-muted-foreground">{student.id}</td><td className="px-4 py-3 text-xs">{student.course}</td><td className="px-4 py-3 text-xs">{student.year}</td><td className="px-4 py-3"><span className={`inline-flex items-center gap-1.5 text-[11px] ${student.status === 'Active' ? '' : 'text-muted-foreground'}`}><i className={`size-1.5 rounded-full ${student.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'}`}/>{student.status}</span></td><td className="px-3 py-3"><button aria-label={`More options for ${student.name}`} className="rounded p-1 text-muted-foreground hover:bg-accent"><MoreHorizontal size={15}/></button></td></tr>)}{shownStudents.length === 0 && <tr><td colSpan="6" className="py-10 text-center text-xs text-muted-foreground">No students match your search.</td></tr>}</tbody></table></div><div className="border-t px-5 py-3 text-[11px] text-muted-foreground">Showing <span className="font-medium text-foreground">{shownStudents.length}</span> of <span className="font-medium text-foreground">{students.length}</span> students</div></section>
  </div>
}

function AddStudentDialog({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', email: '', course: '' })
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  function submit(event) { event.preventDefault(); onCreate(form); onClose() }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={onClose}><form onSubmit={submit} onMouseDown={e => e.stopPropagation()} className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl"><div className="flex items-start justify-between"><div><h2 className="text-lg font-semibold">Add a student</h2><p className="mt-1 text-xs text-muted-foreground">Create a student record for your campus.</p></div><button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"><X size={17}/></button></div><div className="mt-5 space-y-3">{[['name','Full name','e.g. Priya Kumar'],['email','Email address','student@campus.edu'],['course','Course','e.g. Computer Science']].map(([key,label,placeholder])=><label key={key} className="block text-xs font-medium">{label}<input required type={key === 'email' ? 'email' : 'text'} value={form[key]} onChange={update(key)} placeholder={placeholder} className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-ring"/></label>)}</div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onClose} className="h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent">Cancel</button><button type="submit" className="h-9 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">Create student</button></div></form></div>
}

function Placeholder({ page }) { return <div className="grid min-h-[70vh] place-items-center px-6"><div className="max-w-sm text-center"><div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-muted text-primary"><Sparkles size={20}/></div><h1 className="text-xl font-semibold">{page}</h1><p className="mt-2 text-sm text-muted-foreground">This section is being prepared. Your {page.toLowerCase()} tools will appear here.</p></div></div> }

export default function App() {
  const [page, setPage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [students, setStudents] = useState(initialStudents)
  const query = useMemo(() => search.trim(), [search])
  function createStudent(form) {
    const name = form.name.trim()
    const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
    setStudents(current => [{ id: `STU-2026-${String(current.length + 183).padStart(4, '0')}`, name, initials, course: form.course.trim(), year: 'Year 1', status: 'Active' }, ...current])
  }
  return <div className="min-h-screen bg-background text-foreground"><Sidebar page={page} setPage={setPage} open={sidebarOpen} setOpen={setSidebarOpen}/><main className="min-h-screen lg:pl-[260px]"><header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6"><div className="flex items-center gap-3"><button aria-label="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-md p-1.5 hover:bg-accent lg:hidden"><Menu size={17}/></button><span className="hidden text-xs text-muted-foreground sm:inline">Campusly</span><span className="hidden text-muted-foreground sm:inline">/</span><span className="text-xs font-medium">{page}</span></div><div className="flex items-center gap-2"><label className="hidden h-8 w-52 items-center gap-2 rounded-md border px-2.5 md:flex"><Search size={13} className="text-muted-foreground"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students..." className="min-w-0 flex-1 bg-transparent text-[11px] outline-none placeholder:text-muted-foreground"/><kbd className="rounded border bg-muted px-1 text-[9px] text-muted-foreground"><Command size={9}/></kbd></label><button aria-label="Notifications" className="relative rounded-md p-2 text-muted-foreground hover:bg-accent"><Bell size={16}/><i className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary"/></button><div className="mx-1 h-5 w-px bg-border"/><div className="grid size-7 place-items-center rounded-full bg-muted text-[10px] font-semibold">AJ</div></div></header>{page === 'Overview' ? <Dashboard students={students} onAdd={() => setAddOpen(true)} search={search} setSearch={setSearch} query={query}/> : <Placeholder page={page}/>}</main>{addOpen && <AddStudentDialog onClose={() => setAddOpen(false)} onCreate={createStudent}/>}</div>
}
