import base64
import json
import unittest
from unittest.mock import patch

from lambda_handler import database_handler, handler, python_handler


class LambdaHandlerTest(unittest.TestCase):
    def test_separate_service_routes(self):
        with patch("lambda_handler.dispatch", return_value=(200, {"ok": True}, "application/json")) as dispatch:
            for function, path in [(database_handler, "/api/database/status"),
                                   (database_handler, "/api/attendance/photo"),
                                   (python_handler, "/api/ai/status")]:
                self.assertEqual(function({"rawPath": path}, None)["statusCode"], 200)
            self.assertEqual(dispatch.call_count, 3)
            self.assertEqual(database_handler({"rawPath": "/api/ai/status"}, None)["statusCode"], 404)
            self.assertEqual(python_handler({"rawPath": "/api/database/status"}, None)["statusCode"], 404)
            self.assertEqual(dispatch.call_count, 3)

    def test_json_request_preserves_path_query_and_body(self):
        event = {
            "requestContext": {"http": {"method": "POST"}},
            "rawPath": "/api/database/save", "rawQueryString": "example=1",
            "body": '{"data": {}}',
        }
        with patch("lambda_handler.dispatch", return_value=(200, {"saved": True}, "application/json")) as dispatch:
            response = handler(event, None)
        dispatch.assert_called_once_with("POST", "/api/database/save?example=1", b'{"data": {}}')
        self.assertEqual(json.loads(response["body"]), {"saved": True})
        self.assertFalse(response["isBase64Encoded"])

    def test_binary_response_and_encoded_request(self):
        event = {"rawPath": "/api/attendance/photo", "body": "YWJj", "isBase64Encoded": True}
        with patch("lambda_handler.dispatch", return_value=(200, b"jpeg", "image/jpeg")) as dispatch:
            response = handler(event, None)
        dispatch.assert_called_once_with("GET", "/api/attendance/photo", b"abc")
        self.assertTrue(response["isBase64Encoded"])
        self.assertEqual(base64.b64decode(response["body"]), b"jpeg")

    def test_invalid_base64_is_rejected(self):
        response = handler({"body": "!", "isBase64Encoded": True}, None)
        self.assertEqual(response["statusCode"], 400)
