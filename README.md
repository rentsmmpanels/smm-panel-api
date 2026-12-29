# SMM Panel API v2 clients for PHP, Python and Node.js

Small clients with no dependencies for the API that most SMM panels share: one `POST` address (usually `/api/v2`) that takes a `key` and an `action` and answers in JSON. They work with panels in the Perfect Panel format and with panels hosted on [Rentsmmpanels](https://rentsmmpanels.com/).

The full reference of the actions, their parameters and answers is at **[rentsmmpanels.github.io](https://rentsmmpanels.github.io/)**.

Documentation of these clients, with every method, order types, errors and retries: **[smm-panel-api.readthedocs.io](https://smm-panel-api.readthedocs.io/)**.

| File | For |
| --- | --- |
| `SmmPanelApi.php` | PHP 7.4 and newer, with curl or without it |
| `smm_panel_api.py` | Python 3.8 and newer, standard library only |
| `smm-panel-api.mjs` | Node.js 18 and newer, built-in `fetch` |

## Install

Copy the one file you need into your project, or:

```bash
pip install git+https://github.com/rentsmmpanels/smm-panel-api
npm install github:rentsmmpanels/smm-panel-api
```

For Composer, add the repository and require the package:

```json
{
  "repositories": [{ "type": "vcs", "url": "https://github.com/rentsmmpanels/smm-panel-api" }],
  "require": { "rentsmmpanels/smm-panel-api": "dev-main" }
}
```

## Use

The API address and the key are on the API page of your panel.

**PHP**

```php
require 'SmmPanelApi.php';

$api = new SmmPanelApi('https://yourpanel.com/api/v2', 'YOUR_API_KEY');
$services = $api->services();
$order = $api->add(['service' => 1, 'link' => 'https://instagram.com/example', 'quantity' => 1000]);
$status = $api->status($order['order']);
```

**Python**

```python
from smm_panel_api import SmmPanelApi

api = SmmPanelApi("https://yourpanel.com/api/v2", "YOUR_API_KEY")
order = api.add(1, "https://instagram.com/example", 1000)
print(api.status(order["order"]))
```

**Node.js**

```js
import { SmmPanelApi } from 'smm-panel-api';

const api = new SmmPanelApi('https://yourpanel.com/api/v2', 'YOUR_API_KEY');
const { order } = await api.add({ service: 1, link: 'https://instagram.com/example', quantity: 1000 });
console.log(await api.status(order));
```

## Methods

| PHP / Node.js | Python | API action |
| --- | --- | --- |
| `services()` | `services()` | `services` |
| `add(order)` | `add(service, link, quantity, **extra)` | `add` |
| `status(id)`, `multiStatus(ids)` | `status(id)`, `multi_status(ids)` | `status` |
| `refill(id)`, `multiRefill(ids)` | `refill(id)`, `multi_refill(ids)` | `refill` |
| `refillStatus(id)`, `multiRefillStatus(ids)` | `refill_status(id)`, `multi_refill_status(ids)` | `refill_status` |
| `cancel(ids)` | `cancel(ids)` | `cancel` |
| `balance()` | `balance()` | `balance` |
| `call(action, params)` | `call(action, **params)` | any other |

Drip-feed orders take `runs` and `interval`, custom comments take `comments` with one comment per line.

## Errors

When the panel answers `{"error": "..."}`, or with something that is not JSON, the client throws `SmmPanelApiException` (PHP) or `SmmPanelApiError` (Python, Node.js) with the panel's message. When you ask about several orders at once, an error about one order comes back inside the answer, next to that order.

## Tests

`mock_panel.py` is a small fake panel that answers every action with fixed data.

```bash
python3 mock_panel.py 8765 &
php test_php.php
node --test test_node.mjs
python3 test_python.py
```

## Need your own panel?

These clients are made by [Rentsmmpanels](https://rentsmmpanels.com/), where you rent a ready SMM panel with your own domain, providers by API and [child panels](https://rentsmmpanels.com/child-panel) from $3 a month, with 7 days free. Every panel there answers this same API: see [the API of Rentsmmpanels panels](https://rentsmmpanels.com/smm-panel-api).

## License

MIT
