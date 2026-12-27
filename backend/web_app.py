"""Same-origin WSGI application for the built dashboard and shared API."""
import json
import mimetypes
from http import HTTPStatus
from pathlib import Path
from urllib.parse import unquote

from ai_server import dispatch

DIST = Path(__file__).resolve().parents[1] / "dist"
MAX_BODY = 12_000_000


def application(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    method = environ.get("REQUEST_METHOD", "GET")

    def respond(status, body, content_type):
        headers = [("Content-Type", content_type), ("Content-Length", str(len(body)))]
        if path.startswith("/api/"):
            headers.append(("Cache-Control", "no-store"))
        start_response(f"{status} {HTTPStatus(status).phrase}", headers)
        return [b"" if method == "HEAD" else body]

    if path.startswith("/api/"):
        try:
            length = int(environ.get("CONTENT_LENGTH") or 0)
        except ValueError:
            length = -1
        if not 0 <= length <= MAX_BODY:
            return respond(413, b'{"error":"Request is too large."}', "application/json")
        body = environ["wsgi.input"].read(length) if method == "POST" else b""
        query = environ.get("QUERY_STRING", "")
        status, payload, content_type = dispatch(method, path + ("?" + query if query else ""), body)
        encoded = json.dumps(payload).encode("utf-8") if content_type == "application/json" else payload
        return respond(status, encoded, content_type)

    if method not in ("GET", "HEAD"):
        return respond(405, b"Method not allowed", "text/plain")
    root = DIST.resolve()
    target = (root / (unquote(path).lstrip("/") or "index.html")).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        return respond(404, b"Not found", "text/plain")
    return respond(200, target.read_bytes(), mimetypes.guess_type(target.name)[0] or "application/octet-stream")
