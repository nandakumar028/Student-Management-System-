import { useState } from 'react'
import { Database, RefreshCw } from 'lucide-react'

export default function DatabasePanel({ sync, studentCount }) {
  const [confirmed, setConfirmed] = useState(false)
  const { configured, phase, message, candidate } = sync
  const busy = phase === 'connecting' || phase === 'saving' || phase === 'checking'
  const labels = {
    checking: 'Checking configuration', idle: 'Not connected', connecting: 'Connecting',
    review: 'Database workspace found', empty: 'Database workspace is empty',
    connected: 'Connected', saving: 'Saving changes', conflict: 'Sync paused', error: 'Connection needs attention',
  }
  return <section className="panel padded db-panel">
    <div className="panel-head"><div><h2><Database size={17}/> Supabase database</h2><p>{labels[phase]}</p></div></div>
    {!configured && phase !== 'checking' && <p className="muted">Set SUPABASE_DB_PASSWORD in backend/.env, apply the included migration in Supabase, and restart the local backend.</p>}
    {message && <p className="data-note" role="status">{message}</p>}
    {phase === 'review' && <div className="db-choice">
      <p>Supabase contains {candidate?.data?.students?.length ?? 0} students. Loading replaces the browser workspace. Merging keeps database-only students and notes, and uses local values for matching records.</p>
      <label className="consent"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> I understand how loading and merging affect these records.</label>
      <div className="actions"><button className="secondary" disabled={!confirmed} onClick={() => { sync.acceptRemote(); setConfirmed(false) }}>Load database workspace</button><button className="primary" disabled={!confirmed} onClick={() => { sync.mergeLocal(); setConfirmed(false) }}>Merge local records</button></div>
    </div>}
    {phase === 'empty' && <div className="db-choice">
      <p>Uploading sends the current {studentCount} student records, marks, attendance and notes to the configured Supabase project.</p>
      <label className="consent"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> I have permission to upload these records.</label>
      <button className="primary" disabled={!confirmed} onClick={() => { sync.upload(); setConfirmed(false) }}>Upload local workspace</button>
    </div>}
    {phase === 'connected' && <p className="muted">Changes are saved to Supabase automatically. Disconnect to keep subsequent changes in this browser only.</p>}
    <div className="actions">
      {phase === 'connected' ? <button className="secondary" onClick={sync.disconnect}>Disconnect</button> :
        <button className="secondary" disabled={!configured || busy} onClick={() => { setConfirmed(false); sync.connect() }}><RefreshCw size={15}/> Connect / refresh</button>}
    </div>
  </section>
}
