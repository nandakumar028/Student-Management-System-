"""Adapt API Gateway HTTP API events to the shared dashboard API."""
import base64
import binascii
import json

from ai_server import dispatch


def database_handler(event, context):
    path = event.get("rawPath", "")
    if not path.startswith(("/api/database/", "/api/attendance/")):
        return {"statusCode": 404, "body": json.dumps({"error": "Not found."})}
    return handler(event, context)


def python_handler(event, context):
    path = event.get("rawPath", "")
    if not path.startswith("/api/ai/"):
        return {"statusCode": 404, "body": json.dumps({"error": "Not found."})}
    return handler(event, context)


def handler(event, context):
    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "/")
    query = event.get("rawQueryString", "")
    body = event.get("body") or ""
    try:
        raw = base64.b64decode(body, validate=True) if event.get("isBase64Encoded") else body.encode("utf-8")
    except (ValueError, TypeError, binascii.Error):
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid request body."})}
    if len(raw) > 12_000_000:
        return {"statusCode": 413, "body": json.dumps({"error": "Request is too large."})}
    status, payload, content_type = dispatch(method, path + ("?" + query if query else ""), raw)
    binary = content_type != "application/json"
    return {
        "statusCode": status,
        "headers": {"content-type": content_type, "cache-control": "no-store"},
        "isBase64Encoded": binary,
        "body": base64.b64encode(payload).decode("ascii") if binary else json.dumps(payload),
    }
