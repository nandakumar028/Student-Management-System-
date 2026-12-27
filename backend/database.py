"""Supabase Postgres adapter for the dashboard's existing student schema."""
import hashlib
import json
import os
import re

import psycopg
from psycopg.types.json import Jsonb


class RevisionConflict(Exception):
    pass


def configured():
    return bool(os.getenv("DATABASE_URL") or (os.getenv("SUPABASE_DB_HOST") and os.getenv("SUPABASE_DB_PASSWORD")))


def connect():
    options = {"sslmode": "require", "connect_timeout": 8, "prepare_threshold": None}
    if os.getenv("DATABASE_URL"):
        return psycopg.connect(os.environ["DATABASE_URL"], **options)
    return psycopg.connect(
        host=os.environ["SUPABASE_DB_HOST"],
        port=int(os.getenv("SUPABASE_DB_PORT", "5432")),
        dbname=os.getenv("SUPABASE_DB_NAME", "postgres"),
        user=os.getenv("SUPABASE_DB_USER", "postgres"),
        password=os.environ["SUPABASE_DB_PASSWORD"],
        **options,
    )


def student_from_row(row):
    roll, name, initials, course, year, status, attendance, marks, breakdown, details = row
    details = details or {}
    match = re.fullmatch(r"(?:Year\s*)?([1-6])", str(year or ""), re.I)
    entries = details.get("attendanceRecords", [])
    return {
        "id": roll, "name": name, "email": details.get("email", ""), "course": course or "",
        "year": int(match.group(1)) if match else None, "yearLabel": year,
        "status": status or "Unspecified", "marks": marks or [], "attendance": entries,
        "attendancePercent": None if entries else attendance, "assessmentBreakdown": breakdown or [],
        "initials": initials, "profileDetails": {k: v for k, v in details.items() if k not in ("email", "attendanceRecords")},
        "databaseDetails": details, "databaseInitials": initials,
    }


def read_rows(conn, lock=False):
    suffix = " FOR UPDATE" if lock else ""
    rows = conn.execute(
        "SELECT roll_number, name, initials, course, year, status, attendance, marks, assessment_breakdown, details "
        "FROM public.students ORDER BY roll_number" + suffix
    ).fetchall()
    return [student_from_row(row) for row in rows]


def fingerprint(students, settings, revision):
    content = json.dumps([students, settings, revision], sort_keys=True, default=str, separators=(",", ":"))
    return hashlib.sha256(content.encode()).hexdigest()


def client_student(student):
    return {key: value for key, value in student.items() if key not in ("databaseDetails", "databaseInitials")}


def load_workspace():
    with connect() as conn:
        row = conn.execute("SELECT revision, settings FROM academic_hub.workspace WHERE id = 1 FOR SHARE").fetchone()
        if not row:
            raise RuntimeError("Dashboard migration required")
        revision, settings = row
        students = read_rows(conn)
        token = fingerprint(students, settings, revision)
        if not students and revision == 0:
            return {"data": None, "revision": token}
        return {"data": {**settings, "students": [client_student(s) for s in students]}, "revision": token}


def validate_workspace(data):
    if not isinstance(data, dict) or not isinstance(data.get("students"), list) or not isinstance(data.get("scale"), list):
        raise ValueError("Invalid workspace")
    ids = set()
    for student in data["students"]:
        if not isinstance(student, dict) or not isinstance(student.get("id"), str) or not student["id"].strip():
            raise ValueError("Invalid roll number")
        if student["id"] in ids or not isinstance(student.get("name"), str) or not student["name"].strip():
            raise ValueError("Duplicate roll number or missing name")
        ids.add(student["id"])
        if not isinstance(student.get("marks"), list) or not isinstance(student.get("attendance"), list):
            raise ValueError("Invalid student records")


def store_attendance_photo(roll, record_id, image):
    with connect() as conn:
        conn.execute(
            """INSERT INTO academic_hub.attendance_photos (roll_number, record_id, image)
               VALUES (%s, %s, %s)
               ON CONFLICT (roll_number, record_id) DO UPDATE SET image=EXCLUDED.image, created_at=now()""",
            (roll, record_id, image),
        )


def load_attendance_photo(roll, record_id):
    with connect() as conn:
        row = conn.execute(
            "SELECT image FROM academic_hub.attendance_photos WHERE roll_number=%s AND record_id=%s",
            (roll, record_id),
        ).fetchone()
        return bytes(row[0]) if row else None


def save_workspace(data, expected):
    validate_workspace(data)
    with connect() as conn:
        row = conn.execute("SELECT revision, settings FROM academic_hub.workspace WHERE id = 1 FOR UPDATE").fetchone()
        if not row:
            raise RuntimeError("Dashboard migration required")
        revision, settings = row
        existing = read_rows(conn, lock=True)
        if fingerprint(existing, settings, revision) != expected:
            raise RevisionConflict()
        by_id = {s["id"]: s for s in existing}
        incoming = {s["id"] for s in data["students"]}
        for student in data["students"]:
            old = by_id.get(student["id"], {})
            if old and client_student(old) == student:
                continue
            removed_records = {r.get("id") for r in old.get("attendance", [])} - {r.get("id") for r in student["attendance"]}
            removed_records.discard(None)
            if removed_records:
                conn.execute("DELETE FROM academic_hub.attendance_photos WHERE roll_number=%s AND record_id = ANY(%s)",
                             (student["id"], list(removed_records)))
            details = dict(old.get("databaseDetails", {}))
            for key, value in (student.get("profileDetails") or {}).items():
                if key not in ("email", "attendanceRecords"):
                    details[key] = value
            details["email"] = student.get("email", "")
            details["attendanceRecords"] = student["attendance"]
            entries = student["attendance"]
            attendance = (100 * sum(1 for entry in entries if entry.get("present") is True) / len(entries)
                          if entries else student.get("attendancePercent"))
            year = "Year " + str(student["year"]) if student.get("year") else student.get("yearLabel") or "Unspecified"
            initials = (old.get("databaseInitials") if old.get("name") == student["name"]
                        else "".join(part[0] for part in student["name"].split()[:2]))
            breakdown = student.get("assessmentBreakdown", old.get("assessmentBreakdown", []))
            conn.execute(
                """INSERT INTO public.students
                (roll_number, name, initials, course, year, status, attendance, marks, assessment_breakdown, details)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (roll_number) DO UPDATE SET
                  name=EXCLUDED.name, initials=EXCLUDED.initials, course=EXCLUDED.course,
                  year=EXCLUDED.year, status=EXCLUDED.status, attendance=EXCLUDED.attendance,
                  marks=EXCLUDED.marks, assessment_breakdown=EXCLUDED.assessment_breakdown,
                  details=EXCLUDED.details, updated_at=now()""",
                (student["id"], student["name"], initials, student.get("course") or "Unspecified",
                 year, student.get("status") or "Unspecified", attendance, Jsonb(student["marks"]),
                 Jsonb(breakdown), Jsonb(details)),
            )
        removed = set(by_id) - incoming
        for roll in removed:
            conn.execute("DELETE FROM public.students WHERE roll_number = %s", (roll,))
        settings = {key: value for key, value in data.items() if key != "students"}
        conn.execute("UPDATE academic_hub.workspace SET revision = revision + 1, settings = %s WHERE id = 1",
                     (Jsonb(settings),))
        saved = read_rows(conn)
        return {"revision": fingerprint(saved, settings, revision + 1)}
