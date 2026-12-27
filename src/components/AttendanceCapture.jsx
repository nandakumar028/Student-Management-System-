import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'

function jpeg(source, width, height) {
  const ratio = Math.min(1, 1280 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

export default function AttendanceCapture({ photo, onChange }) {
  const [camera, setCamera] = useState(false)
  const [error, setError] = useState('')
  const video = useRef(null)
  useEffect(() => {
    if (!camera) return
    let stopped = false
    let stream
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera unavailable. Upload a photo instead.'); setCamera(false); return
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(media => {
        if (stopped) { media.getTracks().forEach(track => track.stop()); return }
        stream = media
        if (video.current) video.current.srcObject = media
      }).catch(() => { if (!stopped) { setError('Camera access is unavailable. Upload a photo instead.'); setCamera(false) } })
    return () => { stopped = true; stream?.getTracks().forEach(track => track.stop()) }
  }, [camera])
  function capture() {
    if (!video.current?.videoWidth) { setError('Wait for the camera preview.'); return }
    onChange(jpeg(video.current, video.current.videoWidth, video.current.videoHeight))
    setCamera(false); setError('')
  }
  function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 12 * 1024 * 1024) {
      setError('Choose an image smaller than 12 MB.'); return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      try { onChange(jpeg(image, image.width, image.height)); setError(''); setCamera(false) }
      finally { URL.revokeObjectURL(url) }
    }
    image.onerror = () => { URL.revokeObjectURL(url); setError('This image could not be opened.') }
    image.src = url
  }
  return <div className="attendance-capture">
    <div><b>Attendance photo</b><p className="muted">Attach a photo to this student’s dated record.</p></div>
    <div className="scan-options">
      <button type="button" className="secondary" onClick={() => { setError(''); setCamera(true) }}><Camera size={16}/> Open camera</button>
      <label className="secondary upload-label"><ImagePlus size={16}/> Upload photo<input type="file" accept="image/*" onChange={upload}/></label>
    </div>
    {camera && <div className="scan-preview"><video ref={video} autoPlay playsInline muted/>
      <button type="button" className="primary" onClick={capture}><Camera size={16}/> Capture</button>
      <button type="button" className="secondary" onClick={() => setCamera(false)}>Cancel camera</button></div>}
    {photo && <div className="scan-preview"><img src={photo} alt="Attendance photo preview"/>
      <button type="button" className="icon-btn remove-image" aria-label="Remove new photo" onClick={() => onChange('')}><X size={16}/></button></div>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>
}
