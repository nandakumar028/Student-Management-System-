import { apiUrl } from '../utils/apiUrl.js'
import { useEffect, useRef, useState } from 'react'
import { defaultScale } from '../lib/academic.js'

function digest(value) {
  const text = JSON.stringify(value)
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  return String(hash >>> 0)
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))
  }
  return value
}

// Compare the editable fields, ignoring metadata added by the database.
function comparable(data) {
  if (!data) return ''
  const students = data.students.map(s => ({
    id: s.id, name: s.name, email: s.email || '', course: s.course || '',
    year: s.year ?? null, status: s.status || 'Unspecified',
    marks: s.marks ?? [], attendance: s.attendance ?? [],
    attendancePercent: s.attendancePercent ?? null,
    assessmentBreakdown: s.assessmentBreakdown ?? [], profileDetails: s.profileDetails ?? {},
  })).sort((a, b) => a.id.localeCompare(b.id))
  return JSON.stringify(stable({ students, scale: data.scale?.length ? data.scale : defaultScale,
    notes: data.notes ?? [], source: data.source ?? null }))
}

function hasLocalWorkspace() {
  try { return Boolean(localStorage.getItem('academic-dashboard-v1')) } catch { return false }
}

function normalize(data) {
  return { ...data, scale: data.scale?.length ? data.scale : defaultScale, notes: data.notes ?? [] }
}

async function request(path, body) {
  let response
  try {
    response = await fetch(apiUrl('/api/database/' + path), body === undefined
      ? undefined
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('The database API is unreachable. Check the backend connection.')
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error('The configured API endpoint rejected the request. Check that the URL belongs to the deployed Python service.')
  }
  if (response.status === 404) {
    throw new Error('The database API route was not found. Check the deployed Python API URL.')
  }
  if (response.status === 413) throw Object.assign(new Error('The workspace exceeds the hosting request size limit. Save a smaller workspace or use a host that accepts larger requests.'), { status: 413 })
  const payload = await response.json().catch(() => {
    throw new Error('The database API did not return JSON. Check the hosting API route or rewrite.')
  })
  if (path === 'status' && typeof payload?.configured !== 'boolean') throw new Error('The database API returned an invalid status.')
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Database request failed.'), { status: response.status })
  return payload
}

export function useDatabaseSync(data, setData, bundledBaseline = null) {
  const [configured, setConfigured] = useState(false)
  const [phase, setPhase] = useState('checking')
  const [message, setMessage] = useState('')
  const [candidate, setCandidate] = useState(null)
  const [tick, setTick] = useState(0)
  const active = useRef(false)
  const revision = useRef(null)
  const baseline = useRef('')
  const inFlight = useRef(false)
  const hadLocalWorkspace = useRef(hasLocalWorkspace())
  const initialDigest = useRef(digest(data))
  const latest = useRef(data)
  latest.current = data

  function remember(value) {
    try { localStorage.setItem('academic-db-synced', digest(value)) } catch { /* Storage may be unavailable. */ }
  }
  function forget() {
    try { localStorage.removeItem('academic-db-synced') } catch { /* Storage may be unavailable. */ }
  }
  function activate(value, token) {
    active.current = true
    revision.current = token
    baseline.current = JSON.stringify(value)
    remember(value)
    setCandidate(null); setMessage(''); setPhase('connected')
    setTick(n => n + 1)
  }
  function acceptRemote(remote = candidate) {
    if (!remote?.data) return
    const value = normalize(remote.data)
    setData(value)
    activate(value, remote.revision)
  }
  async function connect() {
    active.current = false
    setPhase('connecting'); setMessage(''); setCandidate(null)
    try {
      const remote = await request('connect', {})
      setCandidate(remote)
      setPhase(remote.data ? 'review' : 'empty')
    } catch (error) {
      setPhase('error'); setMessage(error.message || 'Could not connect.')
    }
  }
  async function upload() {
    if (!candidate || candidate.data) return
    const value = latest.current
    setPhase('saving'); setMessage('')
    try {
      const result = await request('save', { data: value, revision: candidate.revision })
      activate(value, result.revision)
    } catch (error) {
      setPhase(error.status === 409 ? 'conflict' : 'error')
      setMessage(error.message || 'Upload failed.')
    }
  }
  async function mergeLocal() {
    if (!candidate?.data) return
    const remote = normalize(candidate.data)
    const local = latest.current
    const students = new Map(remote.students.map(s => [s.id, s]))
    for (const student of local.students) students.set(student.id, student)
    const notes = new Map((remote.notes ?? []).map(note => [note.id, note]))
    for (const note of local.notes ?? []) notes.set(note.id, note)
    const merged = { ...remote, ...local, students: [...students.values()], notes: [...notes.values()] }
    setPhase('saving'); setMessage('')
    try {
      const result = await request('save', { data: merged, revision: candidate.revision })
      setData(merged)
      activate(merged, result.revision)
    } catch (error) {
      setPhase(error.status === 409 ? 'conflict' : 'error')
      setMessage(error.message || 'Merge failed. Local records are preserved.')
    }
  }

  function disconnect() {
    active.current = false
    forget(); setCandidate(null); setMessage(''); setPhase('idle')
  }

  useEffect(() => {
    let cancelled = false
    async function initialize() {
      try {
        const status = await request('status')
        if (cancelled) return
        setConfigured(status.configured)
        setPhase(status.configured ? 'connecting' : 'idle')
        let last = null
        try { last = localStorage.getItem('academic-db-synced') } catch { /* Storage may be unavailable. */ }
        if (status.configured) {
          const remote = await request('connect', {})
          if (cancelled) return
          const local = latest.current
          const unchanged = digest(local) === initialDigest.current
          const same = remote.data && comparable(local) === comparable(remote.data)
          const pristineBundle = bundledBaseline && comparable(local) === comparable(bundledBaseline)
          if (remote.data && (same || (unchanged && (last === digest(local) || !hadLocalWorkspace.current || pristineBundle)))) {
            acceptRemote(remote)
          } else {
            setCandidate(remote)
            setPhase(remote.data ? 'review' : 'empty')
            if (remote.data) setMessage('Local and Supabase records differ. Review before syncing.')
          }
        }
      } catch (error) {
        if (!cancelled) { setPhase('error'); setMessage(error.message || 'Database service is unavailable. Start the local backend.') }
      }
    }
    initialize()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!active.current || inFlight.current || JSON.stringify(data) === baseline.current) return
    const timer = setTimeout(async () => {
      if (!active.current || inFlight.current) return
      const value = latest.current
      const serialized = JSON.stringify(value)
      if (serialized === baseline.current) return
      inFlight.current = true
      setPhase('saving')
      try {
        const result = await request('save', { data: value, revision: revision.current })
        revision.current = result.revision
        baseline.current = serialized
        remember(value)
        setPhase('connected')
      } catch (error) {
        active.current = false
        setPhase(error.status === 409 ? 'conflict' : 'error')
        setMessage(error.message || 'Save failed. Your local changes are preserved.')
      } finally {
        inFlight.current = false
        setTick(n => n + 1)
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [data, tick])

  return { configured, phase, message, candidate, connect, acceptRemote, upload, mergeLocal, disconnect }
}
