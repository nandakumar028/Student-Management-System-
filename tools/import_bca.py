"""Convert a BCA workbook into dashboard data. Requires openpyxl."""
import argparse
import json
from pathlib import Path
import openpyxl

# Detail group starts and their corresponding summary columns.
GROUPS = [
    (4, 4, 1), (7, 5, 1), (10, 6, 1), (13, 7, 1), (16, 8, 1), (19, 9, 1),
    (22, 14, 1), (25, 10, 1), (28, 11, 1), (31, 12, 1), (34, 13, 1),
    (37, 15, 2), (40, 16, 2), (43, 17, 2), (46, 18, 2), (49, 19, 2),
    (52, 20, 2), (55, 21, 2), (58, 26, 2), (61, 22, 2), (64, 23, 2),
    (67, 24, 2), (70, 25, 2), (73, 27, 3), (76, 28, 3), (79, 29, 3),
    (82, 30, 3), (85, 31, 3), (88, 32, 3), (91, 33, 3), (94, 34, 3),
    (97, 35, 3), (100, 36, 4), (103, 37, 4), (106, 38, 4), (109, 39, 4),
    (112, 40, 4), (115, 41, 4), (118, 42, 4), (121, 43, 4), (124, 44, 4), (127, 45, 4),
]

def key(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()

def numeric(value):
    try:
        n = float(value)
        return n if 0 <= n <= 100 else None
    except (ValueError, TypeError):
        return None

def convert(source):
    book = openpyxl.load_workbook(source, read_only=True, data_only=True)
    try:
        details = book["Student Details"]
        summary = book["Marks Summary"]
        marks = book["Detailed Marks"]
        summary_rows = {key(row[1]): row for row in summary.iter_rows(min_row=3, values_only=True) if key(row[1])}
        detail_rows = {key(row[1]): row for row in marks.iter_rows(min_row=4, values_only=True) if key(row[1])}
        headers = next(marks.iter_rows(min_row=2, max_row=2, values_only=True))
        students = []
        differences = 0
        seen = set()
        for row in details.iter_rows(min_row=2, values_only=True):
            reg = key(row[1])
            if not reg or reg in seen:
                continue
            seen.add(reg)
            sr = summary_rows.get(reg, ())
            dr = detail_rows.get(reg, ())
            results = []
            for col, scol, semester in GROUPS:
                sv = sr[scol - 1] if len(sr) >= scol else None
                ue, ia, total = (dr[col - 1:col + 2] if len(dr) >= col + 2 else (None, None, None))
                if sv is None and total is None and ue is None and ia is None:
                    continue
                if sv is not None and total is not None and key(sv).upper() != key(total).upper():
                    differences += 1
                value = sv if sv is not None else total
                score = numeric(value)
                results.append({
                    "id": f"s{semester}-{col}", "subject": key(headers[col - 1]) or f"Subject {col}",
                    "semester": semester, "score": score, "result": key(value).upper() if score is None else "",
                    "credits": None, "ue": ue, "ia": ia, "total": total,
                })
            students.append({"id": reg, "name": key(row[2]), "email": key(row[3]),
                "course": "BCA", "year": None, "status": "Unspecified", "marks": results, "attendance": []})
        print(f"Converted {len(students)} students; {differences} summary/detail differences retained separately.")
        print(f"Unmatched summary IDs: {len(set(summary_rows) - seen)}; detail IDs: {len(set(detail_rows) - seen)}")
        return students
    finally:
        book.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    students = convert(args.workbook)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(students, ensure_ascii=False, indent=2), encoding="utf-8")
