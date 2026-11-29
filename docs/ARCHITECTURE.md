# Architecture

## Product shape

WEALTHSEA separates visualization, normalized observations, provider adapters, and deployment. The initial application is a Vite + React + TypeScript client and a small Node service. The service keeps provider secrets on the server and fans authenticated equity observations out to browser clients.

## Data path

1. Crypto: browser opens one public Binance combined ticker WebSocket connection.
2. Equities: Node service authenticates to Alpaca IEX, subscribes to configured trade symbols, caches the latest trade per symbol, and broadcasts normalized events over /ws/markets.
3. FX: browser requests Frankfurter v2 reference rates and refreshes on a conservative interval.
4. Real estate: Node service fetches the configured property JSON adapter, keeping any bearer token server-side.
5. The UI renders source, status, timestamp, and cadence alongside each observation.

## Normalized event

    {
      "symbol": "BTCUSDT",
      "assetClass": "crypto",
      "price": 0,
      "currency": "USDT",
      "changePct": null,
      "observedAt": "ISO-8601",
      "source": "Provider name",
      "observationType": "ticker | trade | reference | listing | transaction"
    }

Provider-specific values must not be compared until their currencies, periods, and units are normalized. Price return, traded notional, net fund flow, property asking price, and transaction value are different measures.

## Reliability and security

- Reconnect streaming clients with capped exponential backoff.
- Keep secrets in server environment variables only.
- Show a stale/offline state when observations stop arriving.
- Use explicit source attribution and observation timestamps.
- Do not persist user portfolios or personal financial information in the initial release.
- Never infer investment advice from animation or market movement.

## Deployment

Local development runs Vite and the API service together. Production builds the frontend into dist and serves it from the Node process. Docker Compose is provided for self-hosting. The API server can run without any optional paid service; each provider remains independently configurable.
