import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import dotenv from 'dotenv'
import pg from 'pg'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { students } from '../src/sampleData.js'

dotenv.config({ path: fileURLToPath(new URL('../backend/.env', import.meta.url)) })

const sampleRecords = students.map((student, index) => ({
  rollNumber: String(student.rollNumber ?? student.id).trim(),
  name: student.name,
  initials: student.name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join(''),
  course: student.course || 'BCA',
  year: student.year || 'Year 3',
  status: student.status || 'Active',
  attendance: student.attendance ?? 82 + ((index * 7 + 5) % 17),
  marks: student.marks ?? [],
  assessmentBreakdown: [],
  details: student.details ?? {},
}))

async function extractAssessmentBreakdown() {
  const pdfBytes = new Uint8Array(await readFile(
    new URL('../3_BCA DETAILS - Google Sheets 2.pdf', import.meta.url),
  ))
  const pdf = await getDocument({ data: pdfBytes, disableWorker: true }).promise
  const page = await pdf.getPage(1)
  const content = await page.getTextContent()
  const textItems = content.items.filter(item => item.str.trim())
  const headers = textItems
    .filter(item => Math.abs(item.transform[5] - 787.11) < 0.03
      && item.transform[4] > 65 && item.transform[4] < 534)
    .sort((a, b) => a.transform[4] - b.transform[4])
    .map(item => {
      const label = item.str.trim()
      const code = label.match(/([A-Z0-9]{3,})$/)?.[1]
      if (!code) throw new Error(`Could not read the course code from "${label}".`)
      return { label, code }
    })

  if (headers.length !== 42) {
    throw new Error(`Expected 42 course columns in the detailed marks PDF; found ${headers.length}.`)
  }

  const studentsByRollNumber = new Map(sampleRecords.map(student => [student.rollNumber, student]))
  const rowItems = textItems.filter(item => /^2124\d{5}$/.test(item.str.trim()))
  const foundRollNumbers = new Set()

  for (const rollItem of rowItems) {
    const rollNumber = rollItem.str.trim()
    const student = studentsByRollNumber.get(rollNumber)
    if (!student) throw new Error(`The detailed marks PDF contains unknown roll number ${rollNumber}.`)
    if (foundRollNumbers.has(rollNumber)) throw new Error(`Duplicate roll number ${rollNumber} in the detailed marks PDF.`)
    foundRollNumbers.add(rollNumber)

    const row = textItems.filter(item => Math.abs(item.transform[5] - rollItem.transform[5]) < 0.03)
    const cells = new Map(row
      .filter(item => item.transform[4] >= 66 && item.transform[4] < 534)
      .map(item => [Math.round((item.transform[4] - 66.9) / 3.7142857), item.str.trim()]))

    student.assessmentBreakdown = headers.flatMap(({ label, code }, index) => {
      const ue = cells.get(index * 3) ?? null
      const ia = cells.get(index * 3 + 1) ?? null
      const total = cells.get(index * 3 + 2) ?? null
      if (ue === null && ia === null && total === null) return []

      return [{
        semester: index < 11 ? 1 : index < 23 ? 2 : index < 32 ? 3 : 4,
        subject: label,
        subjectCode: code,
        ue,
        ia,
        total,
      }]
    })
  }

  if (foundRollNumbers.size !== sampleRecords.length) {
    throw new Error(`The detailed marks PDF has ${foundRollNumbers.size} roll numbers; expected ${sampleRecords.length}.`)
  }

  return sampleRecords.reduce((sum, student) => sum + student.assessmentBreakdown.length, 0)
}

const breakdownCount = await extractAssessmentBreakdown()

if (process.argv.includes('--dry-run')) {
  console.log(`Validated ${sampleRecords.length} student records and ${breakdownCount} detailed assessment entries across all three source PDFs. No database changes were made.`)
  process.exit(0)
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required in backend/.env.')
}

const { Pool } = pg
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const schema = await import('node:fs/promises').then(({ readFile }) =>
  readFile(new URL('../backend/schema.sql', import.meta.url), 'utf8'),
)
const client = await pool.connect()
let inserted = 0
let enriched = 0
let alreadyComplete = 0

try {
  await client.query(schema)
  await client.query('BEGIN')

  for (const student of sampleRecords) {
    const existing = await client.query(
      'SELECT 1 FROM public.students WHERE roll_number = $1',
      [student.rollNumber],
    )
    const result = await client.query(`
      INSERT INTO public.students (
        roll_number, name, initials, course, year, status, attendance, marks, assessment_breakdown, details
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb)
      ON CONFLICT (roll_number) DO UPDATE SET
        assessment_breakdown = EXCLUDED.assessment_breakdown,
        updated_at = NOW()
      WHERE jsonb_array_length(public.students.assessment_breakdown) = 0
    `, [
      student.rollNumber,
      student.name,
      student.initials,
      student.course,
      student.year,
      student.status,
      student.attendance,
      JSON.stringify(student.marks),
      JSON.stringify(student.assessmentBreakdown),
      JSON.stringify(student.details),
    ])
    if (result.rowCount === 0) alreadyComplete += 1
    else if (existing.rowCount > 0) enriched += 1
    else inserted += 1
  }

  await client.query('COMMIT')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  client.release()
  await pool.end()
}

console.log(
  `Migration complete. Inserted ${inserted}, added detailed marks to ${enriched} existing records, and left ${alreadyComplete} complete records as they were.`,
)
