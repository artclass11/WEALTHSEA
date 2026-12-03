# WEALTHSEA — Market Activity Observatory

An open-source visualization of market activity across crypto, equities, FX, property and other asset classes.

<p align="center">
<a href="https://github.com/artclass11/WEALTHSEA/archive/refs/heads/main.zip"><img alt="Download Source ZIP" src="https://img.shields.io/badge/Download-Source%20ZIP-1F6FEB?style=for-the-badge"></a>
<a href="https://github.com/artclass11/WEALTHSEA#start-locally"><img alt="Open Local Quick Start" src="https://img.shields.io/badge/Open-Local%20Quick%20Start-0F766E?style=for-the-badge"></a>
<a href="https://github.com/artclass11/WEALTHSEA/blob/main/docs/DATA-SOURCES.md"><img alt="Open Data Sources" src="https://img.shields.io/badge/Open-Data%20Sources-4B5563?style=for-the-badge"></a>
<a href="https://www.instagram.com/amormagics/"><img alt="Contact Instagram" src="https://img.shields.io/badge/Contact-Instagram-C13584?style=for-the-badge"></a>
</p>

**Status:** Self-hosted application. Visualized observations are not proof of net capital moving between asset classes; feed coverage depends on provider access.

The source ZIP contains project files, not a prebuilt installer. A public hosted API is not claimed.

**Interested in acquiring, licensing or partnering on this project?** [Contact @amormagics on Instagram](https://www.instagram.com/amormagics/).

## Project documentation

<details>
<summary>Open full setup instructions, technical documentation and project details</summary>

# WEALTHSEA

**A live observatory of market activity — across assets, regions, and economies.**

WEALTHSEA is an open-source, self-hostable visualization for watching market activity move across crypto, equities, foreign exchange, property, and future asset classes. The visual network animates connected observations; the interface keeps the underlying source, update cadence, and data status visible.

> Important: the animated streams visualize observed market activity. They do not represent verified net capital moving from one asset class to another. Price changes, traded volume, reference exchange rates, listing prices, and capital flows are different data types.

## What is in this first build

- Animated global market-activity illustration with connected asset nodes.
- Public Binance ticker WebSocket for selected crypto pairs.
- Optional server-side Alpaca IEX trade stream for US equities.
- Frankfurter reference FX rates and precious-metal reference values, labelled by their publication cadence rather than as live dealing quotes.
- Configurable real-estate JSON feed contract for approved open datasets or licensed providers.
- Per-feed connection states, timestamps, source names, and a health endpoint.
- Docker self-hosting, CI build workflow, MIT license, and contributor/security documentation.

## Start locally

Requirements: Node.js 20.19+ and npm.

1. Clone this repository.
2. Copy .env.example to .env.
3. Install dependencies: npm install
4. Start the app: npm run dev
5. Run checks: npm test and npm run build
6. Open http://localhost:5173

The frontend runs on Vite and the API/WebSocket service runs on port 3001. Crypto and FX adapters work without private credentials. Equities and property data remain clearly marked as not configured until their server-side sources are supplied.

## Enable US equities

Create an Alpaca account and use credentials that have access to the IEX market-data feed. Put the credentials in the server .env file:

    ALPACA_API_KEY=your_key
    ALPACA_SECRET_KEY=your_secret
    ALPACA_SYMBOLS=AAPL,MSFT,NVDA,SPY,QQQ

Restart the server. The integration subscribes to live trade observations for up to 30 configured symbols. Feed coverage and entitlement depend on the Alpaca account. Never put these credentials in browser variables or commit them to Git.

## Enable real-estate observations

Property data is country- and provider-specific. There is no assumed universal real-time free listings API. Configure WEALTHSEA_PROPERTY_FEED_URL and, when needed, WEALTHSEA_PROPERTY_FEED_TOKEN on the server. The endpoint must return a JSON object with a source string and an items array. Records are validated and invalid entries are discarded. See docs/DATA-SOURCES.md for the schema and licensing requirements.

## Data-source truth

| Class | Provider | What the first build shows |
| --- | --- | --- |
| Crypto | Binance public market streams | Streaming 24-hour ticker observations |
| Equities | Alpaca IEX, optional | Last-trade events for configured US symbols |
| FX | Frankfurter v2 | Blended reference rates; usually daily or a few times per day |
| Precious metals | Frankfurter v2 | Gold and silver reference values per troy ounce; not streaming spot quotes |
| Property | User-configured source | Only when a jurisdiction-specific adapter is configured |
| Commodities, bonds, funds, macro | Planned adapters | Not represented as live in this build |

Each source has its own update cadence and market coverage. See docs/DATA-SOURCES.md.

## Self-host with Docker

    cp .env.example .env
    docker compose up --build -d

Open http://localhost:3001. Configure optional providers in .env before starting.

## Project structure

- src/ — React interface and browser data adapters
- server/ — Node API, Alpaca stream proxy, property feed proxy
- docs/ — architecture, data-source notes, roadmap
- .github/workflows/ — CI build

## Open source

WEALTHSEA is released under the MIT License. Provider APIs, datasets, logos, and market data remain subject to their own terms and licenses. See LICENSE and docs/DATA-SOURCES.md.

## Roadmap

The next milestones are historical context, stale-data detection, open property-data imports, additional regional market adapters, and — only when reliable datasets are available — rigorously defined capital-flow visualizations. See docs/ROADMAP.md.

## Disclaimer

WEALTHSEA is an information and visualization project, not investment, legal, tax, or real-estate advice. Data can be delayed, incomplete, revised, or unavailable. Verify important figures with the original provider before acting.


</details>
