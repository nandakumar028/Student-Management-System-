# Academic Information Systems

Academic Information Systems is a responsive student-management dashboard built with React. It includes an academic overview, student roster, semester marks, attendance preview, and a CGPA information page.

## Features

- Search and browse the student roster.
- Review marks by semester and see class-level charts.
- Add student records for the current browser session.
- View responsive layouts for desktop and mobile.

## Technology

- React and JavaScript
- Vite
- Tailwind CSS
- Recharts and Lucide icons

## Get started

You need Node.js and npm installed.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To create and preview a production build, run:

```sh
npm run build
npm run preview
```

## Project structure

```text
src/
  App.jsx                  App shell, navigation, and dashboard pages
  index.css                Global styles and design tokens
  main.jsx                 React entry point
  sampleData.js            Sample student and marks data
  utils/
    studentMetrics.js      Shared student-mark calculations
```

## Data notes

The dashboard uses sample records from `src/sampleData.js`. Attendance values are synthetic demo data, and new students are kept in React state only; this project does not currently have a backend or persistent storage. Verify all records and calculations against official sources before using the dashboard for real academic decisions.

The CGPA page is informational because the supplied marks do not include credit values or official grade-point rules.
