"""Import tab-separated student profile details by registration number."""
import argparse
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

import ai_server  # Loads the local environment.
import database
from psycopg.types.json import Jsonb

FIELDS = {
    "S.NO": "serialNumber", "Official Mail ID": "email", "Date of Birth": "dateOfBirth",
    "Community": "community", "Student Mobile": "studentMobile", "Father Mobile": "fatherMobile",
    "Mother Mobile": "motherMobile", "EMIS Number": "emisNumber", "UMIS Number": "umisNumber",
    "aadhar": "aadhaar", "Address": "address", "Admission No.": "admissionNumber",
    "Blood Group": "bloodGroup", "Father Name": "fatherName", "Mother Name": "motherName",
}


def read_profiles(path):
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, delimiter="\t")
        required = {"Reg. No.", "Names", *FIELDS}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError("The attachment is missing required profile columns.")
        profiles = {}
        for row in reader:
            if None in row or any(value is None for value in row.values()):
                raise ValueError("A row has an unexpected number of columns.")
            roll, name = row["Reg. No."].strip(), row["Names"].strip()
            if not roll or not name or roll in profiles:
                raise ValueError("A roll number or name is missing, or a roll number is duplicated.")
            details = {target: row[column].strip() for column, target in FIELDS.items() if row[column].strip()}
            profiles[roll] = (name, details)
    return profiles


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--apply", action="store_true", help="Save matching profiles to Supabase")
    args = parser.parse_args()
    profiles = read_profiles(args.file)
    with database.connect() as conn:
        conn.execute("SELECT revision FROM academic_hub.workspace WHERE id=1 FOR UPDATE").fetchone()
        existing = {r[0] for r in conn.execute("SELECT roll_number FROM public.students WHERE roll_number = ANY(%s)", (list(profiles),))}
        if len(existing) != len(profiles):
            raise ValueError("Some roll numbers do not match existing students. No changes made.")
        if not args.apply:
            print(f"Ready to update {len(existing)} matching profiles. No changes made.")
            return
        with conn.cursor() as cursor:
            cursor.executemany(
                """UPDATE public.students SET name=%s,
                   details=COALESCE(details, '{}'::jsonb) || %s, updated_at=now()
                   WHERE roll_number=%s""",
                [(name, Jsonb(details), roll) for roll, (name, details) in profiles.items()],
            )
        conn.execute("UPDATE academic_hub.workspace SET revision=revision+1 WHERE id=1")
    print(f"Updated {len(profiles)} student profiles.")


if __name__ == "__main__":
    main()
