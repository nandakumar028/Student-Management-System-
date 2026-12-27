import base64
import json
import unittest
from unittest.mock import patch

from lambda_handler import handler


class LambdaHandlerTest(unittest.TestCase):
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
