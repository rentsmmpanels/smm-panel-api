# Errors and retries

## What is thrown

| Client | Exception |
| --- | --- |
| PHP | `SmmPanelApiException` (a `RuntimeException`) |
| Python | `SmmPanelApiError` |
| Node.js | `SmmPanelApiError` (an `Error`) |

It is thrown in three cases:

1. The panel answers `{"error": "..."}`. The message is the panel's own text, such as `Invalid API key` or `Incorrect request`.
2. The answer is not JSON, for example a maintenance page or a bot check in front of the panel. The message starts with `Unexpected answer (HTTP ...)`.
3. The connection fails or times out. The message starts with `Connection failed`.

When you ask about several orders at once (`multiStatus`, `multiRefill`, `cancel`), an error about one order comes back inside the answer, next to that order, and nothing is thrown. Check each item.

```php
try {
    $order = $api->add(['service' => 1, 'link' => $url, 'quantity' => 1000]);
} catch (SmmPanelApiException $e) {
    error_log('Panel said: ' . $e->getMessage());
}
```

```python
from smm_panel_api import SmmPanelApiError

try:
    order = api.add(1, url, 1000)
except SmmPanelApiError as error:
    print("Panel said:", error)
```

```js
import { SmmPanelApiError } from 'smm-panel-api';

try {
  const { order } = await api.add({ service: 1, link: url, quantity: 1000 });
} catch (error) {
  if (error instanceof SmmPanelApiError) console.error('Panel said:', error.message);
  else throw error;
}
```

## Retrying without paying twice

Actions that only read — `services`, `balance`, `status`, `refill_status` — are safe to repeat. Retry them after a short pause when the error is a connection failure or an answer that is not JSON:

```python
import time
from smm_panel_api import SmmPanelApi, SmmPanelApiError

TEMPORARY = ("Connection failed", "Unexpected answer")


def with_retries(method, *args, attempts=3, pause=2):
    for attempt in range(1, attempts + 1):
        try:
            return method(*args)
        except SmmPanelApiError as error:
            if not str(error).startswith(TEMPORARY) or attempt == attempts:
                raise
            time.sleep(pause * attempt)


api = SmmPanelApi("https://yourpanel.com/api/v2", "YOUR_API_KEY")
status = with_retries(api.status, 23501)  # reading only, so safe to repeat
```

`add` is different. If the connection breaks after the panel has created the order, sending `add` again creates a second order and charges you twice. So:

1. Before you call `add`, save what you are ordering and when.
2. If `add` ends with `Connection failed` or `Unexpected answer`, do not resend at once. Look at the orders page of your panel for an order with the same link and quantity from the last few minutes.
3. Send it again only when you are sure there is no such order.

An error from the panel itself, such as `Incorrect request`, means the order was not created: fix the cause and send it again.

More on this: [API errors on rentsmmpanels.github.io](https://rentsmmpanels.github.io/api-errors.html) and [Calling an SMM panel API safely](https://dev.to/rentsmmpanels/calling-an-smm-panel-api-safely-errors-retries-and-duplicate-orders-3gj2).
