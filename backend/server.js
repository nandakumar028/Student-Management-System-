import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) })

const requiredEnvironment = [
  'DATABASE_URL',
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_ADMIN_EMAILS',
]

for (const name of requiredEnvironment) {
  if (!process.env[name]) {
    throw new Error(`Missing required backend environment variable: ${name}`)
  }
}

const { Pool } = pg
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
)
const adminEmails = new Set(
  process.env.SUPABASE_ADMIN_EMAILS.split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean),
)
const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

const app = express()
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }

    callback(new Error('Origin is not allowed by CORS'))
  },
}))
app.use(express.json({ limit: '128kb' }))

async function requireAdmin(req, res, next) {
  const authorization = req.get('authorization') ?? ''
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : ''

  if (!token) {
    res.status(401).json({ error: 'Sign in is required.' })
    return
  }

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) {
    res.status(401).json({ error: 'Your session is invalid or expired.' })
    return
  }

  const email = data.user.email?.toLowerCase()
  if (!email || !adminEmails.has(email)) {
    res.status(403).json({ error: 'This account is not authorized to access student records.' })
    return
  }

  next()
}

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
await pool.query(schema)

app.get('/health', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ status: 'ok' })
})

app.get('/api/students', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT
      roll_number AS id,
      roll_number AS "rollNumber",
      name,
      initials,
      course,
      year,
      status,
      attendance,
      marks,
      assessment_breakdown AS "assessmentBreakdown",
      details
    FROM public.students
    ORDER BY name, roll_number
  `)
  res.json(rows)
})

app.post('/api/students', requireAdmin, async (req, res) => {
  const rollNumber = typeof req.body?.rollNumber === 'string'
    ? req.body.rollNumber.trim()
    : ''
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : ''
  const course = typeof req.body?.course === 'string' && req.body.course.trim()
    ? req.body.course.trim()
    : 'BCA'

  if (!rollNumber || rollNumber.length > 40 || !name || name.length > 160) {
    res.status(400).json({ error: 'Enter a valid roll number and student name.' })
    return
  }

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid student email address.' })
    return
  }

  if (course.length > 120) {
    res.status(400).json({ error: 'Course name is too long.' })
    return
  }

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
  const details = JSON.stringify({ officialEmail: email })

  try {
    const { rows } = await pool.query(`
      INSERT INTO public.students (
        roll_number, name, initials, course, year, status, attendance, marks, assessment_breakdown, details
      )
      VALUES ($1, $2, $3, $4, 'Year 3', 'Active', 84, '[]'::jsonb, '[]'::jsonb, $5::jsonb)
      RETURNING
        roll_number AS id,
        roll_number AS "rollNumber",
        name,
        initials,
        course,
        year,
        status,
        attendance,
        marks,
        assessment_breakdown AS "assessmentBreakdown",
        details
    `, [rollNumber, name, initials, course, details])
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23505') {
      res.status(409).json({ error: `Roll number ${rollNumber} already exists.` })
      return
    }

    throw error
  }
})

app.use((error, _req, res, _next) => {
  console.error('API request failed:', error.message)
  res.status(500).json({ error: 'The server could not complete the request.' })
})

const port = Number(process.env.PORT ?? 8000)
const host = process.env.API_HOST ?? '127.0.0.1'
const server = app.listen(port, host, () => {
  console.log(`Student API listening on http://${host}:${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      pool.end().then(() => process.exit(0))
    })
  })
}
