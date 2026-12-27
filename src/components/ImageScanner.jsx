import { apiUrl } from '../utils/apiUrl.js'
import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, ScanLine, X } from 'lucide-react'

function jpegForExtraction(canvas) {
  let image = canvas.toDataURL('image/jpeg', 0.88)
  for (const quality of [0.75, 0.6, 0.45]) {
    if (image.length <= 4_000_000) return image
    image = canvas.toDataURL('image/jpeg', quality)
  }
  while (image.length > 4_000_000 && canvas.width > 1 && canvas.height > 1) {
    const smaller = document.createElement('canvas')
    smaller.width = Math.max(1, Math.round(canvas.width * 0.8))
    smaller.height = Math.max(1, Math.round(canvas.height * 0.8))
    smaller.getContext('2d').drawImage(canvas, 0, 0, smaller.width, smaller.height)
    canvas = smaller
    image = canvas.toDataURL('image/jpeg', 0.6)
  }
  return image
}

function imageFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Choose an image file.'))
    if (file.size > 12 * 1024 * 1024) return reject(new Error('Choose an image smaller than 12 MB.'))
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const ratio = Math.min(1, 2000 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * ratio)
      canvas.height = Math.round(image.height * ratio)
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(jpegForExtraction(canvas))
    }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened. Try JPEG or PNG.')) }
    image.src = url
  })
}

export default function ImageScanner({ onExtract, onClose, fixedTask }) {
  const [task, setTask] = useState(fixedTask ?? 'student')
  const [image, setImage] = useState('')
  const [camera, setCamera] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [service, setService] = useState('checking')
  const needsConfirmation = task !== 'student'
  const video = useRef(null)
  const stream = useRef(null)
  useEffect(() => {
    let live = true
    fetch(apiUrl('/api/ai/status')).then(r => {
      if (!r.ok) throw new Error('AI service unavailable')
      return r.json()
    }).then(s => {
      if (typeof s.configured !== 'boolean') throw new Error('Invalid AI status')
      if (live) setService(s.configured ? 'ready' : 'missing-key')
    }).catch(() => { if (live) setService('unavailable') })
    return () => { live = false }
  }, [])
  useEffect(() => {
    if (!camera) return
    let cancelled = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(media => {
        if (cancelled) { media.getTracks().forEach(t => t.stop()); return }
        stream.current = media
        if (video.current) video.current.srcObject = media
      }).catch(() => { if (!cancelled) { setError('Camera access is unavailable. Check browser permissions or upload a photo.'); setCamera(false) } })
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access requires a supported browser on localhost or HTTPS.')
      setCamera(false)
    }
    return () => {
      cancelled = true
      stream.current?.getTracks().forEach(t => t.stop())
      stream.current = null
    }
  }, [camera])
  async function chooseFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try { setImage(await imageFromFile(file)); setCamera(false); setConsent(false); setError('') }
    catch (e) { setError(e.message) }
    event.target.value = ''
  }
  function capture() {
    if (!video.current?.videoWidth) return setError('Wait for the camera preview to start.')
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 2000 / Math.max(video.current.videoWidth, video.current.videoHeight))
    canvas.width = Math.round(video.current.videoWidth * ratio)
    canvas.height = Math.round(video.current.videoHeight * ratio)
    canvas.getContext('2d').drawImage(video.current, 0, 0, canvas.width, canvas.height)
    setImage(jpegForExtraction(canvas)); setCamera(false); setConsent(false); setError('')
  }
  async function extract() {
    if (!image || (needsConfirmation && !consent) || busy) return
    setBusy(true); setError('')
    try {
      const response = await fetch(apiUrl('/api/ai/extract'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, image, consent: true }),
      })
      if (response.status === 413) throw new Error('This image exceeds the hosting size limit. Try a smaller photo.')
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Image extraction failed.')
      onExtract(task, result.data)
    } catch (e) { setError(e.message.includes('JSON') || e.message === 'Failed to fetch' ? 'The AI service could not be reached. Check the backend and try again.' : e.message) }
    finally { setBusy(false) }
  }
  return <div className="scanner">
    <p className="muted">Capture a document or upload a photo, then review the extracted fields before saving.</p>
    {!fixedTask && <label className="field"><span>Record type</span><select value={task} onChange={e => { setTask(e.target.value); setConsent(false) }}>
      <option value="student">Student profile</option><option value="mark">Subject marks</option><option value="attendance">Attendance</option><option value="note">General note</option>
    </select></label>}
    <div className="scan-options">
      <label className="secondary upload-label"><ImagePlus size={16}/> Upload photo<input type="file" accept="image/*" onChange={chooseFile}/></label>
      <button className="secondary" onClick={() => { setError(''); setCamera(true) }}><Camera size={16}/> Open camera</button>
    </div>
    {camera && <div className="scan-preview"><video ref={video} autoPlay playsInline muted/><button className="primary" onClick={capture}><Camera size={16}/> Capture</button><button className="secondary" onClick={() => setCamera(false)}>Cancel camera</button></div>}
    {image && !camera && <div className="scan-preview"><img src={image} alt="Document selected for extraction"/><button className="icon-btn remove-image" aria-label="Remove photo" onClick={() => { setImage(''); setConsent(false) }}><X size={16}/></button></div>}
    {service === 'unavailable' && <p className="data-note">The AI backend is unavailable. Run npm run dev locally, or check the deployed API.</p>}
    {service === 'missing-key' && <p className="data-note">The Deploy API key is missing from the backend. Set DEPLOY_API_KEY in backend/.env locally or in the AWS Lambda environment.</p>}
    {image && needsConfirmation && <label className="consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> I have permission to send this document to the Deploy API for extraction.</label>}
    {image && !needsConfirmation && <p className="data-note">Extract with AI sends this photo to the Deploy API for processing.</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions"><button className="secondary" onClick={onClose} disabled={busy}>Cancel</button>
      <button className="primary" onClick={extract} disabled={!image || (needsConfirmation && !consent) || busy || camera || service !== 'ready'}><ScanLine size={16}/>{busy ? 'Extracting...' : 'Extract with AI'}</button></div>
  </div>
}
