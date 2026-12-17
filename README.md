<<<<<<< HEAD
# Academic Information Systems
=======
# academic Information System
>>>>>>> 6af92cb57fc9a6938b37a496a054ee65a21f65dd

A responsive student-management dashboard built with React, Vite, and a Node.js API backed by Supabase PostgreSQL.

## Features

- Search student, marks, and attendance modules from the shared header search.
- Review student profiles and semester marks.
- Add student records with duplicate roll-number checks.
- Sign in with Supabase Auth; only allowlisted admin emails can access student records.

## Setup

You need Node.js and npm.

```sh
npm ci
```

Copy the example environment files:

```powershell
Copy-Item .env.example .env.local
Copy-Item backend/.env.example backend/.env
```

Set the Supabase URL and publishable/anon key in `.env.local`. In `backend/.env`, set the database connection string, the same Supabase URL and publishable/anon key, and the comma-separated admin email allowlist. The database password belongs only in `backend/.env`; URL-encode special characters in it. Never put it in a `VITE_` variable.

Create the admin account in Supabase Auth and include its email in `SUPABASE_ADMIN_EMAILS`. The API validates the Supabase session and checks that allowlist before returning or creating student records.

Run the frontend and API in separate terminals:

```sh
npm run dev
npm run dev:api
```

The API creates the `public.students` table on startup. Build and preview the frontend with `npm run build` and `npm run preview`.

## Migrate the existing sample roster

The migration script imports the roster and profile data, semester totals, and UE/IA/total assessment components from all three supplied PDFs. It matches records by roll number and keeps the assessment breakdown separate from the summary marks because some totals differ between the two marks sheets. Re-running it adds detailed marks to existing records only when that breakdown is still empty.

First check the source without writing to the database:

```sh
npm run migrate:students -- --dry-run
```

After confirming the record count and configuring `backend/.env`, run:

```sh
npm run migrate:students
```

The dry run checks 55 student records and 1,615 detailed assessment entries without connecting to the database. The actual import includes private student profile fields. Treat the Supabase project and admin accounts accordingly. `src/sampleData.js` is intentionally ignored by Git so those records are not published with the source code; keep the local file and all three PDFs available until migration is complete.

## Project structure

```text
backend/
  schema.sql                 Student table definition
  server.js                  Authenticated PostgreSQL API
  .env.example               Backend configuration template
scripts/
  migrate-sample-data.js     Idempotent sample roster import
src/
  App.jsx                    App shell and dashboard modules
  services/                  Supabase Auth and API clients
  utils/                     Student filtering and calculations
  sampleData.js              Local-only migration input (Git-ignored)
.env.example                 Frontend configuration template
```
