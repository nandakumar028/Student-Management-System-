# Academic Information Systems

A static React and Vite frontend preview for a student-management dashboard.

This version has no login, backend API, database connection, or persistent student records. No student data is bundled with the app, and external services or remote data are not changed.

## Run locally

You need Node.js and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

Build and preview the static frontend with:

```sh
npm run build
npm run preview
```

## Project structure

```text
src/
  App.jsx       Static dashboard preview
  utils/        Student filtering and calculations
```
