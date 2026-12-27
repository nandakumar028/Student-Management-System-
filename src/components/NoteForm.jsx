import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { uid } from '../lib/academic.js'

export default function NoteForm({ note, initial, onSave, onClose }) {
  const [title, setTitle] = useState((note ?? initial)?.title ?? '')
  const [details, setDetails] = useState((note ?? initial)?.details ?? [{ label: '', value: '' }])
  function change(index, key, value) {
    setDetails(rows => rows.map((row, i) => i === index ? { ...row, [key]: value } : row))
  }
  function submit(event) {
    event.preventDefault()
    if (!title.trim()) return
    onSave({ id: note?.id ?? uid(), title: title.trim(),
      details: details.filter(row => row.label.trim() || row.value.trim()).map(row => ({ label: row.label.trim(), value: row.value.trim() })) })
  }
  return <form onSubmit={submit} className="note-form">
    <label className="field"><span>Title</span><input required value={title} onChange={e => setTitle(e.target.value)}/></label>
    {details.map((row, index) => <div className="note-row" key={index}>
      <label className="field"><span>Field</span><input required value={row.label} onChange={e => change(index, 'label', e.target.value)}/></label>
      <label className="field"><span>Value</span><input value={row.value} onChange={e => change(index, 'value', e.target.value)}/></label>
      <button type="button" className="icon-btn" aria-label="Remove field" onClick={() => setDetails(details.filter((_, i) => i !== index))}><Trash2 size={16}/></button>
    </div>)}
    <button type="button" className="secondary" onClick={() => setDetails([...details, { label: '', value: '' }])}><Plus size={16}/> Add field</button>
    <div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save note</button></div>
  </form>
}
