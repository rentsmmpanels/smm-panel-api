# Order types

The `type` of each service in `services()` tells you which fields an order needs. Most services are `Default`.

## Default

`service`, `link` and `quantity`, with `quantity` between the service's `min` and `max`.

```php
$api->add(['service' => 1, 'link' => 'https://instagram.com/example', 'quantity' => 1000]);
```

```python
api.add(1, "https://instagram.com/example", 1000)
```

```js
await api.add({ service: 1, link: 'https://instagram.com/example', quantity: 1000 });
```

## Drip-feed

Drip-feed delivers an order in several runs instead of all at once, which looks more natural. Add `runs` (how many runs) and `interval` (minutes between runs). On most panels `quantity` is the amount of **one** run, so the total is `quantity × runs`, and all runs are paid for when the order is created.

Five runs of 100 views, one every 30 minutes, 500 views in total:

```php
$api->add(['service' => 2, 'link' => $videoUrl, 'quantity' => 100, 'runs' => 5, 'interval' => 30]);
```

```python
api.add(2, video_url, 100, runs=5, interval=30)
```

```js
await api.add({ service: 2, link: videoUrl, quantity: 100, runs: 5, interval: 30 });
```

Only services with drip-feed turned on accept `runs`; many panels show it as `"dripfeed": true` in `services()`. On panels hosted on Rentsmmpanels, `runs` is from 2 to 1000, `interval` is from 5 to 10080 minutes (one week), and the balance has to cover all runs. More in the [drip-feed guide](https://rentsmmpanels.github.io/drip-feed.html).

## Custom comments

Send the comments in `comments`, one per line. The number of lines is the quantity, so `quantity` is usually left out.

```php
$api->add(['service' => 7, 'link' => $postUrl, 'comments' => "Great post!\nLove this\nWow"]);
```

```python
api.add(7, post_url, comments="Great post!\nLove this\nWow")
```

```js
await api.add({ service: 7, link: postUrl, comments: ['Great post!', 'Love this', 'Wow'].join('\n') });
```

## Other types

Packages, mentions, polls and subscriptions take fields of their own; the API page of your panel lists them. Pass them the same way: in the array (PHP) or object (Node.js), as keyword arguments in Python, or through `call('add', ...)`.
