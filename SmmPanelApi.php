<?php
/**
 * SMM Panel API v2 client for PHP 7.4+.
 *
 * Works with any SMM panel that uses the common key/action API (the format Perfect Panel
 * and most panels use), including panels hosted on Rentsmmpanels: https://rentsmmpanels.com
 *
 * Docs: https://rentsmmpanels.github.io/  ·  Source: https://github.com/rentsmmpanels/smm-panel-api  ·  MIT License
 */

class SmmPanelApiException extends RuntimeException
{
}

class SmmPanelApi
{
    /** @var string */
    private $url;
    /** @var string */
    private $key;
    /** @var int */
    private $timeout;

    /**
     * @param string $url     API address of the panel, for example https://yourpanel.com/api/v2
     * @param string $key     your API key from the panel's API page
     * @param int    $timeout seconds to wait for an answer
     */
    public function __construct(string $url, string $key, int $timeout = 30)
    {
        $this->url = $url;
        $this->key = $key;
        $this->timeout = $timeout;
    }

    /** List of services: service, name, type, category, rate, min, max, refill, cancel. */
    public function services(): array
    {
        return $this->call('services');
    }

    /** Account balance: balance, currency. */
    public function balance(): array
    {
        return $this->call('balance');
    }

    /**
     * New order. Usual fields: service, link, quantity.
     * Drip-feed: runs, interval. Custom comments: comments (one per line).
     * Returns ['order' => id].
     */
    public function add(array $order): array
    {
        return $this->call('add', $order);
    }

    /** Status of one order: charge, start_count, status, remains, currency. */
    public function status(int $order): array
    {
        return $this->call('status', ['order' => $order]);
    }

    /** Status of up to 100 orders at once, keyed by order id. */
    public function multiStatus(array $orders): array
    {
        return $this->call('status', ['orders' => self::ids($orders)]);
    }

    /** Ask for a refill of one order. Returns ['refill' => id]. */
    public function refill(int $order): array
    {
        return $this->call('refill', ['order' => $order]);
    }

    /** Ask for refills of several orders. */
    public function multiRefill(array $orders): array
    {
        return $this->call('refill', ['orders' => self::ids($orders)]);
    }

    /** Status of one refill. */
    public function refillStatus(int $refill): array
    {
        return $this->call('refill_status', ['refill' => $refill]);
    }

    /** Status of several refills. */
    public function multiRefillStatus(array $refills): array
    {
        return $this->call('refill_status', ['refills' => self::ids($refills)]);
    }

    /** Cancel orders that have not started yet. */
    public function cancel(array $orders): array
    {
        return $this->call('cancel', ['orders' => self::ids($orders)]);
    }

    /**
     * Any action of the API. Throws SmmPanelApiException when the panel answers with an error
     * or with something that is not JSON.
     */
    public function call(string $action, array $params = []): array
    {
        $body = http_build_query(['key' => $this->key, 'action' => $action] + $params);
        [$code, $raw] = function_exists('curl_init') ? $this->postCurl($body) : $this->postStream($body);
        $data = json_decode((string)$raw, true);
        if (!is_array($data)) {
            throw new SmmPanelApiException('Unexpected answer (HTTP ' . $code . '): ' . substr((string)$raw, 0, 200));
        }
        if (isset($data['error']) && is_string($data['error'])) {
            throw new SmmPanelApiException($data['error']);
        }
        return $data;
    }

    private function postCurl(string $body): array
    {
        $ch = curl_init($this->url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $this->timeout,
            CURLOPT_USERAGENT => 'smm-panel-api-php/1.0',
            CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        ]);
        $raw = curl_exec($ch);
        if ($raw === false) {
            $error = curl_error($ch);
            curl_close($ch);
            throw new SmmPanelApiException('Connection failed: ' . $error);
        }
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return [$code, $raw];
    }

    private function postStream(string $body): array
    {
        $context = stream_context_create(['http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/x-www-form-urlencoded\r\nUser-Agent: smm-panel-api-php/1.0\r\n",
            'content' => $body,
            'timeout' => $this->timeout,
            'ignore_errors' => true,
        ]]);
        $raw = @file_get_contents($this->url, false, $context);
        if ($raw === false) {
            throw new SmmPanelApiException('Connection failed: ' . $this->url);
        }
        $code = 0;
        foreach ($http_response_header ?? [] as $line) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
                $code = (int)$m[1];
            }
        }
        return [$code, $raw];
    }

    private static function ids(array $ids): string
    {
        return implode(',', array_map('intval', $ids));
    }
}
