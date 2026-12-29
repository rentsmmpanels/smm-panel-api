// Tests for the Node.js client. Start the fake panel first: python3 mock_panel.py 8765
// Run: node test_node.mjs          (MOCK_URL changes the address, default http://127.0.0.1:8765)

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SmmPanelApi, SmmPanelApiError } from './smm-panel-api.mjs';

const base = process.env.MOCK_URL || 'http://127.0.0.1:8765';
const api = new SmmPanelApi(`${base}/api/v2`, 'test-key', { timeout: 5000 });

test('services and balance', async () => {
  assert.equal((await api.services())[0].service, 1);
  assert.deepEqual(await api.balance(), { balance: '100.84', currency: 'USD' });
});

test('orders', async () => {
  assert.deepEqual(await api.add({ service: 1, link: 'https://instagram.com/example', quantity: 100 }), { order: 23501 });
  const drip = await api.add({ service: 2, link: 'https://youtu.be/example', quantity: 1000, runs: 5, interval: 30 });
  assert.equal(drip.type, 'dripfeed');
  assert.equal((await api.status(23501)).status, 'Partial');
  const many = await api.multiStatus([23501, 1]);
  assert.equal(many['23501'].remains, '157');
  assert.deepEqual(many['1'], { error: 'Incorrect order ID' });
});

test('refills and cancel', async () => {
  assert.deepEqual(await api.refill(23501), { refill: 1 });
  assert.equal((await api.multiRefill([1, 2])).length, 2);
  assert.deepEqual(await api.refillStatus(1), { status: 'Completed' });
  assert.equal((await api.multiRefillStatus([1, 2]))[1].refill, 2);
  assert.deepEqual((await api.cancel([5, 6]))[0], { order: 5, cancel: 1 });
});

test('errors', async () => {
  await assert.rejects(new SmmPanelApi(`${base}/api/v2`, 'wrong').balance(), (e) => e instanceof SmmPanelApiError && /Invalid API key/.test(e.message));
  await assert.rejects(api.status(999), /Incorrect order ID/);
  await assert.rejects(new SmmPanelApi(`${base}/broken`, 'test-key').balance(), /Unexpected answer/);
  await assert.rejects(new SmmPanelApi('http://127.0.0.1:9/api/v2', 'test-key', { timeout: 2000 }).balance(), /Connection failed/);
});
