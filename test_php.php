<?php
// Tests for the PHP client. Start the fake panel first: python3 mock_panel.py 8765
// Run: php test_php.php            (MOCK_URL changes the address, default http://127.0.0.1:8765)

require __DIR__ . '/SmmPanelApi.php';

$base = getenv('MOCK_URL') ?: 'http://127.0.0.1:8765';
$api = new SmmPanelApi("$base/api/v2", 'test-key', 5);
$failed = 0;

function check(string $name, bool $ok): void
{
    global $failed;
    if (!$ok) $failed++;
    echo ($ok ? 'ok   ' : 'FAIL ') . $name . "\n";
}

function throws(callable $f, string $text): bool
{
    try { $f(); } catch (SmmPanelApiException $e) { return strpos($e->getMessage(), $text) !== false; }
    return false;
}

check('services', $api->services()[0]['service'] === 1);
check('balance', $api->balance() === ['balance' => '100.84', 'currency' => 'USD']);
check('add', $api->add(['service' => 1, 'link' => 'https://instagram.com/example', 'quantity' => 100]) === ['order' => 23501]);
check('add drip-feed', $api->add(['service' => 2, 'link' => 'https://youtu.be/example', 'quantity' => 1000, 'runs' => 5, 'interval' => 30])['type'] === 'dripfeed');
check('status', $api->status(23501)['status'] === 'Partial');
$many = $api->multiStatus([23501, 1]);
check('multi status', $many['23501']['remains'] === '157' && $many['1'] === ['error' => 'Incorrect order ID']);
check('refill', $api->refill(23501) === ['refill' => 1]);
check('multi refill', count($api->multiRefill([1, 2])) === 2);
check('refill status', $api->refillStatus(1) === ['status' => 'Completed']);
check('multi refill status', $api->multiRefillStatus([1, 2])[1]['refill'] === 2);
check('cancel', $api->cancel([5, 6])[0] === ['order' => 5, 'cancel' => 1]);
check('wrong key', throws(fn() => (new SmmPanelApi("$base/api/v2", 'wrong', 5))->balance(), 'Invalid API key'));
check('panel error', throws(fn() => $api->status(999), 'Incorrect order ID'));
check('not json', throws(fn() => (new SmmPanelApi("$base/broken", 'test-key', 5))->balance(), 'Unexpected answer'));
check('no connection', throws(fn() => (new SmmPanelApi('http://127.0.0.1:9/api/v2', 'test-key', 2))->balance(), 'Connection failed'));

echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);
