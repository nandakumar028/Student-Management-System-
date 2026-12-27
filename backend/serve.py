"""Serve the built dashboard and API with Waitress."""
import os
from waitress import serve
from web_app import application, DIST


def main():
    if not (DIST / "index.html").is_file():
        raise SystemExit("Build the dashboard with npm run build first.")
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))
    print(f"Academic Information System listening on {host}:{port}", flush=True)
    serve(application, host=host, port=port, max_request_body_size=12_000_000)


if __name__ == "__main__":
    main()
