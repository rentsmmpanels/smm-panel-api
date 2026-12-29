"""SMM Panel API v2 client for Python 3.8+, with no dependencies.

Works with any SMM panel that uses the common key/action API (the format Perfect Panel
and most panels use), including panels hosted on Rentsmmpanels: https://rentsmmpanels.com

Docs: https://rentsmmpanels.github.io/  ·  Source: https://github.com/rentsmmpanels/smm-panel-api  ·  MIT License
"""

import json
import urllib.error
import urllib.parse
import urllib.request

__all__ = ["SmmPanelApi", "SmmPanelApiError"]
__version__ = "1.0.0"


class SmmPanelApiError(Exception):
    """The panel answered with an error, or with something that is not JSON."""


def _ids(values):
    return ",".join(str(int(v)) for v in values)


class SmmPanelApi:
    """Client for one panel.

    url: API address of the panel, for example https://yourpanel.com/api/v2
    key: your API key from the panel's API page
    """

    def __init__(self, url, key, timeout=30):
        self.url = url
        self.key = key
        self.timeout = timeout

    def call(self, action, **params):
        """Any action of the API. Parameters set to None are left out."""
        data = {"key": self.key, "action": action}
        data.update({k: v for k, v in params.items() if v is not None})
        request = urllib.request.Request(
            self.url,
            data=urllib.parse.urlencode(data).encode(),
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": "smm-panel-api-python/1.0",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                raw, code = response.read(), response.status
        except urllib.error.HTTPError as error:
            raw, code = error.read(), error.code
        except urllib.error.URLError as error:
            raise SmmPanelApiError(f"Connection failed: {error.reason}") from error
        try:
            result = json.loads(raw.decode("utf-8"))
        except ValueError:
            raise SmmPanelApiError(f"Unexpected answer (HTTP {code}): {raw[:200]!r}") from None
        if isinstance(result, dict) and isinstance(result.get("error"), str):
            raise SmmPanelApiError(result["error"])
        return result

    def services(self):
        """List of services: service, name, type, category, rate, min, max, refill, cancel."""
        return self.call("services")

    def balance(self):
        """Account balance: balance, currency."""
        return self.call("balance")

    def add(self, service, link, quantity=None, **extra):
        """New order. Drip-feed: runs=, interval=. Custom comments: comments= (one per line)."""
        return self.call("add", service=service, link=link, quantity=quantity, **extra)

    def status(self, order):
        """Status of one order: charge, start_count, status, remains, currency."""
        return self.call("status", order=order)

    def multi_status(self, orders):
        """Status of up to 100 orders at once, keyed by order id."""
        return self.call("status", orders=_ids(orders))

    def refill(self, order):
        return self.call("refill", order=order)

    def multi_refill(self, orders):
        return self.call("refill", orders=_ids(orders))

    def refill_status(self, refill):
        return self.call("refill_status", refill=refill)

    def multi_refill_status(self, refills):
        return self.call("refill_status", refills=_ids(refills))

    def cancel(self, orders):
        """Cancel orders that have not started yet."""
        return self.call("cancel", orders=_ids(orders))
