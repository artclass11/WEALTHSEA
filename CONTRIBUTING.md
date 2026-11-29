# Contributing to WEALTHSEA

Contributions are welcome. Start with a focused issue or pull request and include the provider, asset class, country coverage, license, and update cadence for any new data integration.

## Development

- Use Node.js 20.19 or newer.
- Copy .env.example to .env.
- Install dependencies with npm install.
- Run npm run dev.
- Run npm run typecheck and npm run build before submitting changes.

## Provider requirements

Every adapter must preserve source attribution, timestamps, freshness, units, currency, regional coverage, and any relevant redistribution restrictions. Never label reference or delayed observations as live. Never commit API keys, access tokens, or sample data that could be mistaken for live market observations.

## Pull requests

Keep PRs small, describe how to reproduce the change, add tests or fixtures where practical, and include screenshots for substantial UI changes. Be respectful and avoid financial advice or performance claims.
