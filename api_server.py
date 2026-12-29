"""
SwarmSec Optional Live API Bridge (zero extra dependencies — stdlib http.server)
Connects the deployed/local React frontend directly to your real Docker lab
(MongoDB, Neo4j, Redis).

Usage:
    source .venv/bin/activate
    python api_server.py
    # Exposes http://localhost:8000/api/health, /api/stats, /api/incidents,
    # /api/detections, /api/contexts, /api/topology
"""

import json
import os
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse

from dotenv import load_dotenv
from pymongo import DESCENDING, MongoClient

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

PORT = int(os.environ.get("API_PORT", 8000))
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = "swarmsec"


def _json_default(obj):
    if isinstance(obj, datetime):
        return obj.isoformat()
    return str(obj)


def _get_db():
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
    client.admin.command("ping")
    return client[DB_NAME]


class SwarmSecAPIHandler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload, default=_json_default).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(204, {})

    def log_message(self, format, *args):
        print(f"[swarmsec-api] {self.address_string()} - {format % args}")

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/")
        qs = parse_qs(parsed.query)
        limit = min(int(qs.get("limit", ["30"])[0]), 200)

        try:
            db = _get_db()
        except Exception as e:
            return self._send(503, {"ok": False, "error": f"MongoDB unreachable: {e}"})

        if path in ("/api/health", ""):
            return self._send(200, {"ok": True, "service": "swarmsec-api", "db": DB_NAME})

        if path == "/api/stats":
            pipeline = [
                {"$group": {"_id": {"$ifNull": ["$scenario", "$rule_result.scenario"]}, "count": {"$sum": 1}}}
            ]
            scenarios = {
                (d["_id"] or "unknown"): d["count"] for d in db.detections.aggregate(pipeline)
            }
            return self._send(
                200,
                {
                    "total_detections": db.detections.count_documents({}),
                    "total_contexts": db.contexts.count_documents({}),
                    "total_remediations": db.remediations.count_documents({}),
                    "total_verified": db.verified_fixes.count_documents({}),
                    "total_incidents": db.incidents.count_documents({}),
                    "passed": db.verified_fixes.count_documents({"status": "pass"}),
                    "failed": db.verified_fixes.count_documents({"status": "fail"}),
                    "auto_remediated": db.incidents.count_documents({"type": "auto_remediated"}),
                    "escalated": db.incidents.count_documents({"type": "escalated"}),
                    "scenarios": scenarios,
                },
            )

        if path in ("/api/incidents", "/api/detections", "/api/contexts", "/api/remediations", "/api/verified_fixes"):
            col = path.split("/")[-1]
            docs = list(db[col].find({}, {"_id": 0}).sort("_id", DESCENDING).limit(limit))
            return self._send(200, {"collection": col, "count": len(docs), "items": docs})

        if path == "/api/topology":
            return self._send(
                200,
                {
                    "nodes": ["web", "api", "db", "admin"],
                    "edges": [
                        {"from": "web", "to": "api"},
                        {"from": "api", "to": "db"},
                        {"from": "admin", "to": "api"},
                        {"from": "admin", "to": "db"},
                    ],
                },
            )

        return self._send(404, {"error": f"Unknown endpoint: {path}"})


if __name__ == "__main__":
    print(f"SwarmSec API Bridge listening on http://localhost:{PORT}")
    print("Endpoints: /api/health, /api/stats, /api/incidents, /api/detections, /api/contexts, /api/topology")
    server = HTTPServer(("0.0.0.0", PORT), SwarmSecAPIHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down SwarmSec API Bridge.")
        server.server_close()
