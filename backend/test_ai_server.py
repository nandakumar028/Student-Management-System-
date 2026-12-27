import io
import json
import os
import unittest
from unittest.mock import Mock, patch

from ai_server import Extracted, Handler, extract_with_glm


class ExtractionTests(unittest.TestCase):
    def request(self, payload):
        handler = Handler.__new__(Handler)
        body = json.dumps(payload).encode()
        handler.path = "/api/ai/extract"
        handler.headers = {"Content-Length": str(len(body))}
        handler.rfile = io.BytesIO(body)
        handler.send_json = Mock()
        handler.do_POST()
        return handler.send_json.call_args

    @patch.dict(os.environ, {"DEPLOY_API_KEY": ""})
    def test_missing_key(self):
        self.assertEqual(self.request({"task": "student", "consent": True, "image": "data:image/png;base64,YQ=="}).args[0], 503)

    @patch.dict(os.environ, {"DEPLOY_API_KEY": "test-placeholder"})
    def test_consent_required(self):
        self.assertEqual(self.request({"task": "student", "consent": False, "image": "data:image/png;base64,YQ=="}).args[0], 400)

    @patch("ai_server.extract_with_glm")
    @patch.dict(os.environ, {"DEPLOY_API_KEY": "test-placeholder"})
    def test_extract(self, extract):
        data = dict.fromkeys(["name", "registration_number", "email", "course", "year", "subject",
                              "semester", "score", "result_code", "credits", "date", "present", "title"])
        data.update(name="Example Student", details=[])
        extract.return_value = Extracted(**data)
        call = self.request({"task": "student", "consent": True, "image": "data:image/png;base64,YQ=="})
        self.assertEqual(call.args[0], 200)
        self.assertEqual(call.args[1]["data"]["name"], "Example Student")
        extract.assert_called_once_with("student", "data:image/png;base64,YQ==")

    @patch("ai_server.urlopen")
    @patch.dict(os.environ, {"DEPLOY_API_KEY": "test-placeholder"})
    def test_vision_payload(self, send):
        data = dict.fromkeys(["name", "registration_number", "email", "course", "year", "subject",
                              "semester", "score", "result_code", "credits", "date", "present", "title"])
        data.update(name="Example Student", details=[])
        send.return_value.__enter__.return_value = io.BytesIO(json.dumps({
            "choices": [{"message": {"content": json.dumps(data)}}]
        }).encode())
        result = extract_with_glm("student", "data:image/png;base64,YQ==")
        payload = json.loads(send.call_args.args[0].data)
        self.assertEqual(payload["messages"][1]["content"][1]["type"], "image_url")
        self.assertEqual(result.name, "Example Student")


if __name__ == "__main__":
    unittest.main()
