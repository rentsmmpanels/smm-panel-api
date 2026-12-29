# SMM Panel API clients

Small clients for the API that most SMM panels share, in **PHP**, **Python** and **Node.js**, with no dependencies. The API has one `POST` address, usually `/api/v2`, that takes your `key` and an `action` and answers in JSON. The clients work with panels in the Perfect Panel format and with every panel hosted on [Rentsmmpanels](https://rentsmmpanels.com/).

| File | Language | Needs |
| --- | --- | --- |
| `SmmPanelApi.php` | PHP | 7.4 or newer; uses curl when it is installed |
| `smm_panel_api.py` | Python | 3.8 or newer, standard library only |
| `smm-panel-api.mjs` | Node.js | 18 or newer, built-in `fetch` |

Source code: [github.com/rentsmmpanels/smm-panel-api](https://github.com/rentsmmpanels/smm-panel-api) · License: MIT

## Install

Each client is a single file, so you can simply copy it into your project. Or install it:

```bash
# PHP, from Packagist
composer require rentsmmpanels/smm-panel-api

# Python
pip install git+https://github.com/rentsmmpanels/smm-panel-api

# Node.js
npm install github:rentsmmpanels/smm-panel-api
```

The PHP package is on [Packagist](https://packagist.org/packages/rentsmmpanels/smm-panel-api).

## Quick start

The API address and your key are on the API page of your panel.

### PHP

```php
require 'SmmPanelApi.php'; // or require 'vendor/autoload.php' with Composer

$api = new SmmPanelApi('https://yourpanel.com/api/v2', 'YOUR_API_KEY');

$balance = $api->balance(); // ['balance' => '100.84', 'currency' => 'USD']
$order = $api->add([
    'service'  => 1,
    'link'     => 'https://instagram.com/example',
    'quantity' => 1000,
]); // ['order' => 23501]

$status = $api->status($order['order']);
echo $status['status'], ', remains: ', $status['remains'], PHP_EOL;
```

### Python

```python
from smm_panel_api import SmmPanelApi

api = SmmPanelApi("https://yourpanel.com/api/v2", "YOUR_API_KEY")

print(api.balance())  # {'balance': '100.84', 'currency': 'USD'}
order = api.add(1, "https://instagram.com/example", 1000)  # {'order': 23501}

status = api.status(order["order"])
print(status["status"], "remains:", status["remains"])
```

### Node.js

```js
import { SmmPanelApi } from 'smm-panel-api';

const api = new SmmPanelApi('https://yourpanel.com/api/v2', 'YOUR_API_KEY');

console.log(await api.balance()); // { balance: '100.84', currency: 'USD' }
const { order } = await api.add({ service: 1, link: 'https://instagram.com/example', quantity: 1000 });

const status = await api.status(order);
console.log(status.status, 'remains:', status.remains);
```

!!! warning "Keep the key secret"
    Anyone with your key can spend your balance. Keep it in an environment variable or in a config file outside the web root, and never put it in code that runs in the browser.

## Next

- [Methods](methods.md): every method and what the panel answers.
- [Order types](orders.md): default orders, drip-feed and custom comments.
- [Errors and retries](errors.md): what is thrown, and how to retry without paying twice.
- [Testing](testing.md): run your code against a fake panel that never spends money.
- The reference of every API action, with requests and answers: [rentsmmpanels.github.io](https://rentsmmpanels.github.io/).

## Need your own panel?

These clients are made by [Rentsmmpanels](https://rentsmmpanels.com/), where you rent a ready SMM panel on your own domain, connect providers by API and sell [child panels](https://rentsmmpanels.com/child-panel) to your resellers. Plans start at [$3 a month, with 7 days free](https://rentsmmpanels.com/pricing). Every panel there answers this same API: see [the API of Rentsmmpanels panels](https://rentsmmpanels.com/smm-panel-api), or look around the [demo](https://rentsmmpanels.com/demo).
