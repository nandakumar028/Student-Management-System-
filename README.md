# Academic Hub

A responsive student management dashboard built with React, Vite, Tailwind CSS, Recharts and Lucide.

## Run locally

Install Node.js and npm, then run these commands from this directory.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite.

```sh
npm run build
npm run preview
```

Run calculation tests with

```sh
npm test
```

## Features

- Overview metrics and semester performance chart
- Searchable student directory, profiles, and student creation, editing and deletion
- Subject marks by semester with credits
- Daily attendance records with present and absent status
- Credit-weighted CGPA calculator with an editable grading scale
- Browser-local persistence, JSON export, sample data restoration and record clearing
- Responsive navigation and forms

## BCA workbook setup

The local BCA dataset contains 55 students and 1,646 subject results across semesters I-IV. It is loaded automatically on a fresh browser. If an existing browser has other records, use Load BCA dataset in the sidebar to replace them after confirmation. Export existing records first if needed.

The Marks Summary sheet supplies the displayed score or result code. UE, IA and the Detailed Marks total are retained separately. The source contains 49 differences between summary and detailed totals, which are preserved for review. RA and AAA remain nonnumeric results.

The import includes registration number, name and official email. Sensitive personal identifiers, family contacts and addresses are omitted. Attendance, credits and grading rules were not supplied. Add attendance and credits in the dashboard and configure the grading scale before calculating CGPA. Unresolved results or missing credits prevent a CGPA calculation.

To regenerate the local data from a workbook with the same layout, install Python and openpyxl, then run:

```sh
python -m pip install openpyxl
python tools/import_bca.py "path/to/BCA_Complete_Student_Data.xlsx" src/data/bca-students.json
```

The generated JSON is excluded from version control. The Vite build includes it when present, so keep builds containing student records private. Without the local JSON the app uses fictional sample records. Restart the development server after regenerating the file.

The default grading scale is illustrative. Configure it to match your institution before using CGPA results.

## Storage

When Supabase is configured, the dashboard loads the shared workspace and automatically saves changes there. Browser storage remains a local copy and fallback. Export records from the sidebar to keep a JSON copy.

## Supabase sync

The dashboard maps roll numbers to `public.students.roll_number`, student profiles to the existing columns, and email and dated attendance to `details`. Marks and assessment breakdowns are retained as JSON. Existing account and role tables are left unchanged. This integration does not add student or teacher sign-in.

1. Review `supabase/migrations/001_dashboard_sync.sql` and run it once in the Supabase SQL Editor for the matching existing schema. It adds dashboard workspace settings and allows missing attendance values by removing the attendance default and NOT NULL constraint. Existing attendance values are retained.
2. Set `SUPABASE_DB_PASSWORD` in the local `backend/.env` file. The provided host is already included. Alternatively set `DATABASE_URL` to the connection string from your Supabase project. Keep the file private and restart the backend after changes.
3. Start the app with `npm run dev:ai`. The dashboard connects automatically. If local records differ, open Database to load the shared workspace or merge local records. Merging keeps database-only records and uses local values for matching roll numbers and notes. Export local records first if needed. For an empty database, confirm the initial upload in Database.
4. Once connected, edits are saved automatically. A conflicting database change pauses sync until you review and reload. Disconnect to keep further edits local.

Live connection requires your database password and access to the matching project. The dashboard does not upload anything until you confirm. Only upload student records you have permission to store in this project.

## Project structure

```text
src/
  components/     Shared forms, scanner and student list
  pages/          Dashboard views
  hooks/          Database synchronization
  lib/            Academic calculations and local data
  utils/          Search and result ordering
  data/           Optional local BCA dataset
  App.jsx         Navigation and workspace state
  index.css       Dashboard styles
backend/          Local API and database adapter
supabase/         Dashboard migration
tests/            Frontend tests
tools/            Development and workbook import scripts
```

Dependencies, local environments and generated builds are excluded from version tracking. Run `npm ci` to install frontend dependencies and `npm run build` to generate a production build.

## GLM photo and camera import

Scan image accepts a photo or camera capture. Choose Student profile, Subject marks, Attendance or General note. After permission to send the image to the Deploy API, review the extracted fields and save manually. The application does not save the image.

### Configure Deploy on Windows

Set your Deploy API key in `backend/.env` locally.

```text
DEPLOY_API_KEY=your_deploy_api_key
GLM_MODEL=zai-org/glm-5.3-flash
```

The server sends images to `https://api-sf1-cdn.deploy.com/api/v1/chat/completions`. It requests a non-streaming JSON response and validates the extracted fields. The model must be available to your Deploy account and accept image input. Live access has not been verified without a key.

Start both services from the project directory with `npm run dev:ai`. Restart after changing the key. Previous OpenAI and Gemini keys are unused. Keep keys out of frontend files and chat. Requests may incur charges. Only send documents you have permission to share with Deploy.

To recreate the Python environment if needed

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

Run offline backend tests with

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py"
```

Extraction may make mistakes. Check names, registration numbers, dates and marks before saving. The app does not identify people from faces.
