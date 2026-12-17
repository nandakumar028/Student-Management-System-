import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'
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
  details: student.details ?? {},
}))

if (process.argv.includes('--dry-run')) {
  console.log(`Validated ${sampleRecords.length} sample records. No database changes were made.`)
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

try {
  await client.query(schema)
  await client.query('BEGIN')

  for (const student of sampleRecords) {
    const result = await client.query(`
      INSERT INTO public.students (
        roll_number, name, initials, course, year, status, attendance, marks, details
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb)
      ON CONFLICT (roll_number) DO NOTHING
    `, [
      student.rollNumber,
      student.name,
      student.initials,
      student.course,
      student.year,
      student.status,
      student.attendance,
      JSON.stringify(student.marks),
      JSON.stringify(student.details),
    ])
    inserted += result.rowCount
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
  `Migration complete. Inserted ${inserted} records; skipped ${sampleRecords.length - inserted} existing roll numbers.`,
)
