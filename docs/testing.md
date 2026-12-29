# Testing

## A fake panel

`mock_panel.py`, in the repository, is a tiny fake panel. It needs only Python 3, answers every action with fixed data and never spends money, so you can test your own code against it.

```bash
python3 mock_panel.py 8765 &
```

Point your code at `http://127.0.0.1:8765/api/v2` with the key `test-key`.

| Request | Answer |
| --- | --- |
| `services` | two services: 1 Instagram Followers (refill and cancel), 2 YouTube Views (drip-feed) |
| `balance` | `{"balance": "100.84", "currency": "USD"}` |
| `add` with service 1 or 2 and a link | `{"order": 23501}`; with `runs`, `{"order": 23502, "type": "dripfeed"}` |
| `add` with another service or no link | `{"error": "Incorrect request"}` |
| `status` of order 23501 | `Partial`, 157 remains |
| `status` of any other order | `{"error": "Incorrect order ID"}` |
| `refill`, `refill_status`, `cancel` | success for every order |
| any request with another key | `{"error": "Invalid API key"}` |
| any request to `/broken` | an HTML page, to test answers that are not JSON |

## The tests of the clients

With the fake panel running:

```bash
php test_php.php
node --test test_node.mjs
python3 test_python.py
```

They check every method, the errors and the answers that are not JSON.
