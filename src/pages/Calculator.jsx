import { useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import { cgpa, defaultScale, format } from '../lib/academic.js'
import Field from '../components/Field.jsx'

const number = value => Number(value)

export default function Calculator({ students, scale, onScale }) {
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
