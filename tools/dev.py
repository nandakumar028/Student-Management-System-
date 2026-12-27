"""Run the local AI API and Vite together."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
npm = shutil.which("npm")
if not npm:
    raise SystemExit("npm was not found. Install Node.js and npm first.")
flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
api = subprocess.Popen([sys.executable, str(root / "backend" / "ai_server.py")], cwd=root, creationflags=flags)
try:
    subprocess.run([npm, "run", "dev"], cwd=root, check=False)
finally:
    api.terminate()
    try:
        api.wait(timeout=5)
    except subprocess.TimeoutExpired:
        api.kill()
