import { useEffect, useRef, useState } from 'react'
import { defaultScale } from './data.js'

function digest(value) {
  const text = JSON.stringify(value)
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  return String(hash >>> 0)
}

function normalize(data) {
  return { ...data, scale: data.scale?.length ? data.scale : defaultScale, notes: data.notes ?? [] }
}

async function request(path, body) {
  const response = await fetch('/api/database/' + path, body === undefined
    ? undefined
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Database request failed.'), { status: response.status })
  return payload
}

export function useDatabaseSync(data, setData) {
  const [configured, setConfigured] = useState(false)
  const [phase, setPhase] = useState('checking')
  const [message, setMessage] = useState('')
  const [candidate, setCandidate] = useState(null)
  const [tick, setTick] = useState(0)
  const active = useRef(false)
  const revision = useRef(null)
  const baseline = useRef('')
  const inFlight = useRef(false)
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
        setPhase('idle')
        let last = null
        try { last = localStorage.getItem('academic-db-synced') } catch { /* Storage may be unavailable. */ }
        if (status.configured && last) {
          const remote = await request('connect', {})
          if (cancelled) return
          if (remote.data && last === digest(latest.current)) acceptRemote(remote)
          else {
            setCandidate(remote); setPhase(remote.data ? 'review' : 'empty')
            setMessage('Local and database records need review before syncing.')
          }
        }
      } catch {
        if (!cancelled) { setPhase('error'); setMessage('Database service is unavailable. Start the local backend.') }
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

  return { configured, phase, message, candidate, connect, acceptRemote, upload, disconnect }
}
