import { useState } from 'react'
import { ArrowLeft, Pencil } from 'lucide-react'

const missing = '—'
const label = key => String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase())
const display = value => value == null || value === '' ? missing : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)

function DetailValue({ value }) {
  if (Array.isArray(value)) return value.length
    ? <ul className="profile-detail-list">{value.map((item, i) => <li key={i}><DetailValue value={item}/></li>)}</ul> : missing
  if (value && typeof value === 'object') return <dl className="profile-nested">
    {Object.entries(value).map(([key, item]) => <div key={key}><dt>{label(key)}</dt><dd><DetailValue value={item}/></dd></div>)}
  </dl>
  return display(value)
}

function IdentityNumber({ value }) {
  const [visible, setVisible] = useState(false)
  if (!value) return missing
  return <span className="profile-id-value">
    {visible ? value : '•••• ' + String(value).slice(-4)}
    <button className="secondary" type="button" onClick={() => setVisible(v => !v)}>{visible ? 'Hide' : 'Show'}</button>
  </span>
}

function ProfileSection({ title, entries, className = '' }) {
  return <section className="panel padded"><h2>{title}</h2>
    <dl className={'profile-grid ' + className}>{entries.map(([name, value]) => <div key={name}>
      <dt>{name}</dt><dd>{value}</dd>
    </div>)}</dl>
  </section>
}

export default function StudentProfile({ student, onBack, onEdit }) {
  const details = student.profileDetails ?? {}
  const known = new Set(['serialNumber', 'dateOfBirth', 'community', 'studentMobile', 'fatherMobile', 'motherMobile',
    'emisNumber', 'umisNumber', 'aadhaar', 'address', 'admissionNumber', 'bloodGroup', 'fatherName', 'motherName'])
  const extra = Object.entries(details).filter(([key]) => !known.has(key))
  const entries = pairs => pairs.map(([name, value]) => [name, <DetailValue key={name} value={value}/>])
  return <div className="student-profile">
    <div className="profile-toolbar">
      <button className="secondary" onClick={onBack}><ArrowLeft size={16}/> Student directory</button>
      <button className="primary" onClick={onEdit}><Pencil size={16}/> Edit profile</button>
    </div>
    <section className="panel profile-identity">
      <div className="profile-person"><span className="profile-avatar">{student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</span>
        <div><div className="eyebrow">STUDENT PROFILE</div><h2>{student.name}</h2><p>Roll number {student.id}</p></div>
      </div>
      <span className={'badge ' + (student.status === 'Active' ? 'good' : 'neutral')}>{student.status || 'Unspecified'}</span>
    </section>
    <ProfileSection title="Personal information" entries={entries([
      ['Full name', student.name], ['Date of birth', details.dateOfBirth], ['Community', details.community], ['Blood group', details.bloodGroup],
    ])}/>
    <ProfileSection title="Contact information" entries={entries([
      ['Official email', student.email], ['Student mobile', details.studentMobile], ['Address', details.address],
    ])}/>
    <ProfileSection title="Parent information" className="profile-parent-grid" entries={entries([
      ['Father name', details.fatherName], ['Father mobile', details.fatherMobile],
      ['Mother name', details.motherName], ['Mother mobile', details.motherMobile],
    ])}/>
    <ProfileSection title="Academic enrollment" entries={[
      ...entries([['Serial number', details.serialNumber], ['Registration number', student.id],
        ['Course', student.course], ['Year', student.year ?? student.yearLabel], ['Status', student.status],
        ['EMIS number', details.emisNumber], ['UMIS number', details.umisNumber], ['Admission number', details.admissionNumber]]),
      ['Aadhaar number', <IdentityNumber key="aadhaar" value={details.aadhaar}/>],
    ]}/>
    {extra.length > 0 && <ProfileSection title="Additional information" entries={extra.map(([key, value]) =>
      [label(key), <DetailValue key={key} value={value}/>])}/>}
  </div>
}
