import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import web_app


class WebAppTests(unittest.TestCase):
    def request(self, path, method="GET", body=b""):
        response = {}
        def start(status, headers):
            response.update(status=status, headers=dict(headers))
        result = web_app.application({
            "PATH_INFO": path, "REQUEST_METHOD": method,
            "CONTENT_LENGTH": str(len(body)), "wsgi.input": io.BytesIO(body),
        }, start)
        return response, b"".join(result)

    def test_api_uses_shared_dispatch(self):
        with patch("web_app.dispatch", return_value=(200, {"configured": True}, "application/json")) as dispatch:
            response, body = self.request("/api/database/status")
        self.assertTrue(response["status"].startswith("200"))
        self.assertTrue(json.loads(body)["configured"])
        dispatch.assert_called_once_with("GET", "/api/database/status", b"")

    def test_built_static_files(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(web_app, "DIST", Path(directory)):
            (Path(directory) / "index.html").write_text("Dashboard", encoding="utf-8")
            response, body = self.request("/")
        self.assertTrue(response["status"].startswith("200"))
        self.assertEqual(body, b"Dashboard")
