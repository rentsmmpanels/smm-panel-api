/**
 * SMM Panel API v2 client for Deno, Node.js 18+, Bun and browsers, with no dependencies.
 *
 * Works with any SMM panel that uses the common key/action API (the format most panels
 * use), including panels hosted on [Rentsmmpanels](https://rentsmmpanels.com/).
 * Full reference of actions and answers: https://rentsmmpanels.github.io/
 *
 * @example
 * ```ts
 * import { SmmPanelApi } from "jsr:@rentsmmpanels/smm-panel-api";
 *
 * const api = new SmmPanelApi("https://yourpanel.com/api/v2", "YOUR_API_KEY");
 * const { balance, currency } = await api.balance();
 * const { order } = await api.add({ service: 1, link: "https://instagram.com/example", quantity: 1000 });
 * console.log(balance, currency, await api.status(order));
 * ```
 *
 * @module
 */

/** Error answered by the panel (`{"error": "..."}`) or raised when the request fails. */
export class SmmPanelApiError extends Error {
  /** @param message text of the error */
  constructor(message: string) {
    super(message);
    this.name = "SmmPanelApiError";
  }
}

/** One service from the `services` action. */
export interface Service {
  /** Service id to use in `add`. */
  service: number | string;
  /** Service name. */
  name: string;
  /** Service type, for example `Default`, `Drip-feed` or `Custom Comments`. */
  type: string;
  /** Category name. */
  category: string;
  /** Price per 1000 units. */
  rate: string;
  /** Minimum quantity. */
  min: string;
  /** Maximum quantity. */
  max: string;
  /** Whether refills can be requested. */
  refill?: boolean;
  /** Whether the order can be canceled before it starts. */
  cancel?: boolean;
}

/** Answer of the `balance` action. */
export interface Balance {
  /** Balance as a decimal string. */
  balance: string;
  /** Currency code, for example `USD`. */
  currency: string;
}

/** Fields of a new order for the `add` action. */
export interface NewOrder {
  /** Service id. */
  service: number | string;
  /** Link to the profile, post or video. */
  link: string;
  /** Quantity; for drip-feed, the quantity of each run. */
  quantity?: number;
  /** Number of runs for drip-feed orders. */
  runs?: number;
  /** Minutes between runs for drip-feed orders. */
  interval?: number;
  /** Custom comments, one per line. */
  comments?: string;
  /** Any other field the service needs. */
  [field: string]: string | number | undefined;
}

/** Answer of the `add` action. */
export interface OrderCreated {
  /** Id of the new order. */
  order: number | string;
}

/** Status of one order. */
export interface OrderStatus {
  /** Amount charged for the order. */
  charge: string;
  /** Count before the order started. */
  start_count: string;
  /** `Pending`, `In progress`, `Partial`, `Completed` or `Canceled`. */
  status: string;
  /** Units not delivered yet; for `Partial` orders, the part to refund. */
  remains: string;
  /** Currency code. */
  currency: string;
}

/** Options of the client. */
export interface ClientOptions {
  /** Timeout of one request in milliseconds. Default 30000. */
  timeout?: number;
}

/** Parameters of an API call; `undefined` and `null` values are left out. */
export type Params = Record<string, string | number | undefined | null>;

const ids = (values: Array<number | string>): string =>
  values.map((v) => Math.trunc(Number(v))).join(",");

/** Client for the SMM Panel API v2. */
export class SmmPanelApi {
  /** API address of the panel. */
  readonly url: string;
  /** API key. */
  readonly key: string;
  /** Timeout of one request in milliseconds. */
  readonly timeout: number;

  /**
   * @param url API address of the panel, for example `https://yourpanel.com/api/v2`
   * @param key your API key from the panel's API page
   * @param options request options
   */
  constructor(url: string, key: string, options: ClientOptions = {}) {
    this.url = url;
    this.key = key;
    this.timeout = options.timeout ?? 30000;
  }

  /** Calls any action of the API and returns the parsed JSON answer. */
  async call<T = unknown>(action: string, params: Params = {}): Promise<T> {
    const body = new URLSearchParams({ key: this.key, action });
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) body.append(name, String(value));
    }
    let response: Response;
    try {
      response = await fetch(this.url, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(this.timeout),
      });
    } catch (error) {
      throw new SmmPanelApiError(`Connection failed: ${(error as Error).message}`);
    }
    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new SmmPanelApiError(
        `Unexpected answer (HTTP ${response.status}): ${text.slice(0, 200)}`,
      );
    }
    if (data !== null && typeof data === "object" && typeof (data as { error?: unknown }).error === "string") {
      throw new SmmPanelApiError((data as { error: string }).error);
    }
    return data as T;
  }

  /** Lists the services of the panel. */
  services(): Promise<Service[]> {
    return this.call<Service[]>("services");
  }

  /** Returns the account balance. */
  balance(): Promise<Balance> {
    return this.call<Balance>("balance");
  }

  /** Places an order. For drip-feed orders pass `runs` and `interval`. */
  add(order: NewOrder): Promise<OrderCreated> {
    return this.call<OrderCreated>("add", order);
  }

  /** Returns the status of one order. */
  status(order: number | string): Promise<OrderStatus> {
    return this.call<OrderStatus>("status", { order });
  }

  /** Returns the status of up to 100 orders at once, keyed by order id. */
  multiStatus(
    orders: Array<number | string>,
  ): Promise<Record<string, OrderStatus | { error: string }>> {
    return this.call<Record<string, OrderStatus | { error: string }>>("status", {
      orders: ids(orders),
    });
  }

  /** Asks the provider to refill an order. */
  refill(order: number | string): Promise<{ refill: number | string }> {
    return this.call<{ refill: number | string }>("refill", { order });
  }

  /** Returns the status of a refill request. */
  refillStatus(refill: number | string): Promise<{ status: string }> {
    return this.call<{ status: string }>("refill_status", { refill });
  }

  /** Cancels orders that have not started yet. */
  cancel(
    orders: Array<number | string>,
  ): Promise<Array<{ order: number | string; cancel: number | { error: string } }>> {
    return this.call<Array<{ order: number | string; cancel: number | { error: string } }>>(
      "cancel",
      { orders: ids(orders) },
    );
  }
}
