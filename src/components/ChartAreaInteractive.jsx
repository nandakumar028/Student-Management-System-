import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { average } from '../lib/academic.js'

export default function ChartAreaInteractive({ students }) {
  const [period, setPeriod] = useState('All')
  const allChart = Array.from({ length: 8 }, (_, i) => ({ semester: 'Sem ' + (i + 1), index: i + 1,
    marks: average(students.flatMap(s => s.marks.filter(m => m.semester === i + 1).map(m => m.score).filter(Number.isFinite))) })).filter(v => v.marks !== null)
  const chart = period === 'Last 2' ? allChart.slice(-2) : period === 'Last 4' ? allChart.slice(-4) : allChart
  return <section className="panel chart-panel"><div className="panel-head"><div><h2>Academic performance</h2><p>Average marks by semester</p></div>
      <div className="segmented" aria-label="Chart period">{['All', 'Last 4', 'Last 2'].map(p => <button key={p} aria-pressed={period === p} className={period === p ? 'selected' : ''} onClick={() => setPeriod(p)}>{p}</button>)}</div></div>
      <div className="chart">{chart.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 12, right: 14, left: -18, bottom: 0 }}>
        <defs><linearGradient id="performanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.25}/><stop offset="100%" stopColor="#2563eb" stopOpacity={0.03}/></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0"/><XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="marks" name="Average marks" stroke="#2563eb" strokeWidth={2.5} fill="url(#performanceFill)" dot={{ r: 4 }}/></AreaChart></ResponsiveContainer> : <div className="empty">Add marks to see performance.</div>}</div>
    </section>
}
