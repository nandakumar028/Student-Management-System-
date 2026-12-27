import unittest

import database


class StudentMappingTests(unittest.TestCase):
    def test_existing_student_mapping(self):
        row = ("R001", "Test Student", "TS", "BCA", "Year 3", "Active", 82.5,
               [{"subject": "Math", "score": 80}], [], {"email": "test@example.com", "extra": "kept"})
        student = database.student_from_row(row)
        self.assertEqual(student["year"], 3)
        self.assertEqual(student["attendancePercent"], 82.5)
        self.assertEqual(student["email"], "test@example.com")
        self.assertNotIn("databaseDetails", database.client_student(student))
        self.assertNotIn("databaseInitials", database.client_student(student))

    def test_dated_attendance_takes_precedence(self):
        row = ("R002", "Test Student", "TS", "BCA", "Year 1", "Active", 84,
               [], [], {"attendanceRecords": [{"date": "2026-01-01", "present": True}]})
        student = database.student_from_row(row)
        self.assertIsNone(student["attendancePercent"])
        self.assertEqual(len(student["attendance"]), 1)

    def test_duplicate_rolls_rejected(self):
        student = {"id": "R1", "name": "Test", "marks": [], "attendance": []}
        with self.assertRaises(ValueError):
            database.validate_workspace({"students": [student, student], "scale": []})

    def test_fingerprint_changes_with_revision(self):
        self.assertNotEqual(database.fingerprint([], {}, 1), database.fingerprint([], {}, 2))


if __name__ == "__main__":
    unittest.main()
