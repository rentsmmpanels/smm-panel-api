// SMM Panel API v2 client for Node.js 18+ (and browsers that allow the request), with no dependencies.
//
// Works with any SMM panel that uses the common key/action API (the format Perfect Panel
// and most panels use), including panels hosted on Rentsmmpanels: https://rentsmmpanels.com
//
// Docs: https://rentsmmpanels.github.io/  ·  Source: https://github.com/rentsmmpanels/smm-panel-api  ·  MIT License

export class SmmPanelApiError extends Error {}

const ids = (values) => values.map((v) => Math.trunc(Number(v))).join(',');

export class SmmPanelApi {
  /**
   * @param {string} url API address of the panel, for example https://yourpanel.com/api/v2
   * @param {string} key your API key from the panel's API page
   * @param {{timeout?: number}} [options] timeout in milliseconds
   */
  constructor(url, key, { timeout = 30000 } = {}) {
    this.url = url;
    this.key = key;
    this.timeout = timeout;
  }

  /** Any action of the API. Parameters set to undefined or null are left out. */
  async call(action, params = {}) {
    const body = new URLSearchParams({ key: this.key, action });
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) body.append(name, String(value));
    }
    let response;
    try {
      response = await fetch(this.url, {
        method: 'POST',
        body,
        headers: { 'User-Agent': 'smm-panel-api-node/1.0' },
        signal: AbortSignal.timeout(this.timeout),
      });
    } catch (error) {
      throw new SmmPanelApiError(`Connection failed: ${error.message}`);
    }
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new SmmPanelApiError(`Unexpected answer (HTTP ${response.status}): ${text.slice(0, 200)}`);
    }
    if (data && typeof data.error === 'string') throw new SmmPanelApiError(data.error);
    return data;
  }

  /** List of services: service, name, type, category, rate, min, max, refill, cancel. */
  services() { return this.call('services'); }

  /** Account balance: balance, currency. */
  balance() { return this.call('balance'); }

  /** New order: { service, link, quantity }. Drip-feed: runs, interval. Custom comments: comments. */
  add(order) { return this.call('add', order); }

  /** Status of one order: charge, start_count, status, remains, currency. */
  status(order) { return this.call('status', { order }); }

  /** Status of up to 100 orders at once, keyed by order id. */
  multiStatus(orders) { return this.call('status', { orders: ids(orders) }); }

  refill(order) { return this.call('refill', { order }); }

  multiRefill(orders) { return this.call('refill', { orders: ids(orders) }); }

  refillStatus(refill) { return this.call('refill_status', { refill }); }

  multiRefillStatus(refills) { return this.call('refill_status', { refills: ids(refills) }); }

  /** Cancel orders that have not started yet. */
  cancel(orders) { return this.call('cancel', { orders: ids(orders) }); }
}
