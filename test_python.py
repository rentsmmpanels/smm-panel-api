"""Tests for the Python client against mock_panel.py.  Run: python3 test_python.py"""

import os
import threading
import unittest

import mock_panel
from smm_panel_api import SmmPanelApi, SmmPanelApiError

PORT = int(os.environ.get("MOCK_PORT", "8766"))
BASE = f"http://127.0.0.1:{PORT}"


class ClientTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        threading.Thread(target=mock_panel.serve, args=(PORT,), daemon=True).start()
        import time
        time.sleep(0.3)
        cls.api = SmmPanelApi(BASE + "/api/v2", "test-key", timeout=5)

    def test_services_and_balance(self):
        services = self.api.services()
        self.assertEqual(services[0]["service"], 1)
        self.assertEqual(self.api.balance(), {"balance": "100.84", "currency": "USD"})

    def test_orders(self):
        self.assertEqual(self.api.add(1, "https://instagram.com/example", 100), {"order": 23501})
        drip = self.api.add(2, "https://youtu.be/example", 1000, runs=5, interval=30)
        self.assertEqual(drip["type"], "dripfeed")
        self.assertEqual(self.api.status(23501)["status"], "Partial")
        many = self.api.multi_status([23501, 1])
        self.assertEqual(many["23501"]["remains"], "157")
        self.assertEqual(many["1"], {"error": "Incorrect order ID"})

    def test_refills_and_cancel(self):
        self.assertEqual(self.api.refill(23501), {"refill": 1})
        self.assertEqual(len(self.api.multi_refill([1, 2])), 2)
        self.assertEqual(self.api.refill_status(1), {"status": "Completed"})
        self.assertEqual(self.api.multi_refill_status([1, 2])[1]["refill"], 2)
        self.assertEqual(self.api.cancel([5, 6])[0], {"order": 5, "cancel": 1})

    def test_errors(self):
        with self.assertRaisesRegex(SmmPanelApiError, "Invalid API key"):
            SmmPanelApi(BASE + "/api/v2", "wrong", timeout=5).balance()
        with self.assertRaisesRegex(SmmPanelApiError, "Incorrect order ID"):
            self.api.status(999)
        with self.assertRaisesRegex(SmmPanelApiError, "Unexpected answer"):
            SmmPanelApi(BASE + "/broken", "test-key", timeout=5).balance()
        with self.assertRaisesRegex(SmmPanelApiError, "Connection failed"):
            SmmPanelApi("http://127.0.0.1:9/api/v2", "test-key", timeout=2).balance()


if __name__ == "__main__":
    unittest.main()
