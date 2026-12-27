import io
import json
import unittest
from unittest.mock import patch
from ai_server import Handler


class AttendancePhotoTests(unittest.TestCase):
    def request(self, image):
        handler = Handler.__new__(Handler)
        body = json.dumps({"student": "R1", "record": "A1", "image": image}).encode()
        handler.path = "/api/attendance/photo"
        handler.headers = {"Content-Length": str(len(body))}
        handler.rfile = io.BytesIO(body)
        with patch.object(handler, "send_json") as response:
            handler.do_POST()
            return response.call_args.args

    @patch("ai_server.database.store_attendance_photo")
    def test_jpeg_photo(self, store):
        self.assertEqual(self.request("data:image/jpeg;base64,/9hhYmM=")[0], 200)
        store.assert_called_once_with("R1", "A1", b"\xff\xd8abc")

    @patch("ai_server.database.store_attendance_photo")
    def test_invalid_photo(self, store):
        self.assertEqual(self.request("data:image/jpeg;base64,YWJj")[0], 400)
        store.assert_not_called()
