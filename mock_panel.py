"""A small fake SMM panel for the tests: answers the API v2 actions with fixed data.

Run: python3 mock_panel.py 8765   (then point the clients at http://127.0.0.1:8765/api/v2, key "test-key")
"""

import json
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY = "test-key"
SERVICES = [
    {"service": 1, "name": "Instagram Followers", "type": "Default", "category": "Instagram",
     "rate": "0.90", "min": "50", "max": "10000", "refill": True, "cancel": True, "dripfeed": False},
    {"service": 2, "name": "YouTube Views", "type": "Default", "category": "YouTube",
     "rate": "1.20", "min": "100", "max": "1000000", "refill": False, "cancel": False, "dripfeed": True},
]
ORDERS = {23501: {"charge": "0.27", "start_count": "3572", "status": "Partial", "remains": "157", "currency": "USD"}}


def answer(form):
    if form.get("key") != KEY:
        return {"error": "Invalid API key"}
    action = form.get("action")
    if action == "services":
        return SERVICES
    if action == "balance":
        return {"balance": "100.84", "currency": "USD"}
    if action == "add":
        if form.get("service") not in ("1", "2") or not form.get("link"):
            return {"error": "Incorrect request"}
        if form.get("runs"):
            return {"order": 23502, "type": "dripfeed"}
        return {"order": 23501}
    if action == "status":
        if "orders" in form:
            out = {}
            for order in form["orders"].split(","):
                out[order] = ORDERS.get(int(order), {"error": "Incorrect order ID"})
            return out
        return ORDERS.get(int(form.get("order", 0)), {"error": "Incorrect order ID"})
    if action == "refill":
        if "orders" in form:
            return [{"order": int(o), "refill": 1} for o in form["orders"].split(",")]
        return {"refill": 1}
    if action == "refill_status":
        if "refills" in form:
            return [{"refill": int(r), "status": "Completed"} for r in form["refills"].split(",")]
        return {"status": "Completed"}
    if action == "cancel":
        return [{"order": int(o), "cancel": 1} for o in form["orders"].split(",")]
    return {"error": "Incorrect request"}


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        form = {k: v[0] for k, v in urllib.parse.parse_qs(self.rfile.read(length).decode()).items()}
        if self.path == "/broken":
            body, kind = b"<html>Maintenance</html>", "text/html"
        else:
            body, kind = json.dumps(answer(form)).encode(), "application/json"
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


def serve(port):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.serve_forever()


if __name__ == "__main__":
    serve(int(sys.argv[1]) if len(sys.argv) > 1 else 8765)
