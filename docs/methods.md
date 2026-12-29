# Methods

The three clients have the same methods. PHP and Node.js take an order as an array or an object; Python takes the main fields as arguments and the rest as keyword arguments. Every method returns the panel's JSON answer: an array in PHP, a dict or a list in Python, an object or an array in Node.js. In Node.js every method returns a Promise.

| PHP / Node.js | Python | API action |
| --- | --- | --- |
| `services()` | `services()` | `services` |
| `balance()` | `balance()` | `balance` |
| `add(order)` | `add(service, link, quantity, **extra)` | `add` |
| `status(id)`, `multiStatus(ids)` | `status(id)`, `multi_status(ids)` | `status` |
| `refill(id)`, `multiRefill(ids)` | `refill(id)`, `multi_refill(ids)` | `refill` |
| `refillStatus(id)`, `multiRefillStatus(ids)` | `refill_status(id)`, `multi_refill_status(ids)` | `refill_status` |
| `cancel(ids)` | `cancel(ids)` | `cancel` |
| `call(action, params)` | `call(action, **params)` | any action |

The answers below are examples; numbers often come as strings, so convert them before you compare or add them up.

## services()

The services the panel sells. `service` is the id you order with, and `rate` is the price for 1000.

```json
[
  {"service": 1, "name": "Instagram Followers", "type": "Default", "category": "Instagram",
   "rate": "0.90", "min": "50", "max": "10000", "refill": true, "cancel": true}
]
```

`refill` and `cancel` say whether those actions work for the service. Some panels also add `dripfeed`.

## balance()

```json
{"balance": "100.84", "currency": "USD"}
```

## add(order)

Creates an order and returns its id:

```json
{"order": 23501}
```

| Field | When | Meaning |
| --- | --- | --- |
| `service` | always | the id from `services()` |
| `link` | always | the page, post or profile to promote |
| `quantity` | most services | how many |
| `runs`, `interval` | drip-feed | see [Order types](orders.md#drip-feed) |
| `comments` | custom comments | one comment per line |

```php
$api->add(['service' => 1, 'link' => $url, 'quantity' => 500]);
```

```python
api.add(1, url, 500)
api.add(2, url, 100, runs=5, interval=30)  # other fields as keyword arguments
```

```js
await api.add({ service: 1, link: url, quantity: 500 });
```

Fields set to `null` (PHP, Node.js), `None` (Python) or `undefined` (Node.js) are not sent.

## status(id) and multiStatus(ids)

One order:

```json
{"charge": "0.27", "start_count": "3572", "status": "Partial", "remains": "157", "currency": "USD"}
```

`status` is one of `Pending`, `In progress`, `Processing`, `Completed`, `Partial` or `Canceled`. `remains` is how much was not delivered; for a `Partial` order, panels usually return the money for that part.

Up to 100 orders at once, keyed by order id. An order the panel does not know gets its own error inside the answer, and nothing is thrown:

```php
$api->multiStatus([23501, 99999]);
```

```json
{
  "23501": {"charge": "0.27", "start_count": "3572", "status": "Partial", "remains": "157", "currency": "USD"},
  "99999": {"error": "Incorrect order ID"}
}
```

## refill(id), refillStatus(id) and their multi versions

Only for services with `"refill": true`.

| Call | Answer |
| --- | --- |
| `refill(23501)` | `{"refill": 1}`, the id of the refill |
| `multiRefill([23501, 23502])` | `[{"order": 23501, "refill": 1}, {"order": 23502, "refill": 2}]` |
| `refillStatus(1)` | `{"status": "Completed"}` |
| `multiRefillStatus([1, 2])` | `[{"refill": 1, "status": "Completed"}, {"refill": 2, "status": "Pending"}]` |

## cancel(ids)

Takes a list, even for one order, and works only for services with `"cancel": true` and orders that have not started yet:

```json
[{"order": 23501, "cancel": 1}]
```

An order that cannot be cancelled gets an error inside its item instead.

## call(action, params)

For an action that has no method here, or a field these methods do not send:

```php
$api->call('services');
```

```python
api.call("services")
```

```js
await api.call('services');
```

## Timeouts

| Client | How | Default |
| --- | --- | --- |
| PHP | third argument of the constructor, in seconds | 30 |
| Python | `SmmPanelApi(url, key, timeout=30)`, in seconds | 30 |
| Node.js | `new SmmPanelApi(url, key, { timeout: 30000 })`, in milliseconds | 30000 |
