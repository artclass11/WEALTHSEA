# Data sources and honesty rules

WEALTHSEA is a visualization and data-integration project, not a market-data vendor. A feed is only labelled live when a streaming source is connected and emitting current observations. Reference, delayed, unconfigured, and offline states must remain visually distinct.

## Current adapters

| Asset class | Adapter | Cadence / status | Credentials |
| --- | --- | --- | --- |
| Crypto | Binance public market WebSocket ticker streams | Streaming 24-hour ticker updates | None for public market streams; availability depends on regional access and provider terms |
| US equities | Alpaca Market Data WebSocket on the IEX feed | Streaming trades when configured; coverage and entitlements depend on the user's Alpaca plan | Server-side API key and secret |
| FX | Frankfurter v2 blended reference rates | Reference observations, usually daily or a few times per day; not executable intraday quotes | None |
| Precious metals | Frankfurter v2 XAU/USD and XAG/USD reference rates | Reference values per troy ounce; source publication cadence | None |
| Real estate | Configurable JSON feed contract | Depends on the connected jurisdiction-specific open dataset or licensed source | Optional server-side bearer token |

## Why the labels matter

- A crypto 24-hour ticker is a rolling-window summary refreshed by trade activity. Its 24-hour quote volume is activity, not net money inflow.
- The Alpaca integration subscribes to trades. It reports last-trade observations, not consolidated global equity coverage or a complete order book.
- Frankfurter explicitly describes its data as reference rates, not live trading quotes. Its provider observations can update at different intervals.
- Real-estate listing and transaction data are fragmented by country, region, licensing, and publication schedule. There is no assumed universal, free, real-time property feed in this project.

Precious-metal values are central-bank/provider reference observations when available; they are not guaranteed real-time spot prices. Property records are validated server-side and only displayed with a source link, currency, region, and observation timestamp.

The animated network is an illustration of observed market activity and connected data feeds. Its initial intensity responds to the aggregate 24-hour quote volume of the selected Binance crypto pairs only; it is not normalized against other asset classes. It must not be described as measured cross-asset capital allocation unless a future adapter supplies a validated flow dataset with a documented definition, unit, period, and source.

## Real-estate feed contract

Set WEALTHSEA_PROPERTY_FEED_URL on the server to a JSON endpoint that returns:

    {
      "source": "Open data portal / provider name",
      "items": [
        {
          "id": "record-123",
          "label": "Residential transaction",
          "price": 325000,
          "currency": "EUR",
          "region": "Example region",
          "observedAt": "2026-11-29T08:00:00Z",
          "url": "https://example.org/record/123"
        }
      ]
    }

Only connect sources whose redistribution and usage terms permit the intended display. Keep source names, observation dates, currency, region, and source record links attached to each item. Do not scrape private portals or bypass access controls.

## Adding providers

Implement a provider adapter with:
1. a documented endpoint and authentication model;
2. a clear observation timestamp and update cadence;
3. rate-limit handling, retry/backoff, and stale-data detection;
4. normalized units and explicit currencies;
5. attribution, licensing, and geographic coverage notes;
6. tests using recorded fixtures with secrets removed.

Do not put private API keys in browser environment variables or commit them to Git.
