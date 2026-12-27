"""Run the local AI API and Vite together."""
import shutil
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener
from pathlib import Path

root = Path(__file__).resolve().parents[1]
npm = shutil.which("npm")
if not npm:
    raise SystemExit("npm was not found. Install Node.js and npm first.")
api = subprocess.Popen([sys.executable, str(root / "backend" / "ai_server.py")], cwd=root)
try:
    opener = build_opener(ProxyHandler({}))
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        if api.poll() is not None:
            raise SystemExit("The Python API stopped during startup. Check the error above.")
        try:
            with opener.open("http://127.0.0.1:8001/api/ai/status", timeout=2) as response:
                if response.status == 200:
                    break
        except (URLError, TimeoutError, OSError):
            time.sleep(0.25)
    else:
        raise SystemExit("The Python API did not start in time.")
    subprocess.run([npm, "run", "dev:frontend"], cwd=root, check=False)
finally:
    if api.poll() is None:
        api.terminate()
    try:
        api.wait(timeout=5)
    except subprocess.TimeoutExpired:
        api.kill()
