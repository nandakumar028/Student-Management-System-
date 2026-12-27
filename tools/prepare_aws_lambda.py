"""Stage only the files needed by the AWS Lambda build."""
from pathlib import Path
from shutil import copy2

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / ".aws-build" / "lambda"
FILES = ("ai_server.py", "database.py", "lambda_handler.py", "requirements.txt")

if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        copy2(ROOT / "backend" / name, DEST / name)
    print(f"Prepared {len(FILES)} files in {DEST}")
