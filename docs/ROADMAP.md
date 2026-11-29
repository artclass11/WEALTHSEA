# WEALTHSEA roadmap

## Foundation — current iteration
- [x] Open-source repository foundation and self-hosted application shell
- [x] Animated cross-asset market activity illustration
- [x] Public crypto ticker WebSocket adapter
- [x] Optional Alpaca IEX equities trade adapter with server-side credentials
- [x] Frankfurter FX and precious-metal reference-rate adapters with accurate cadence labels
- [x] Configurable real-estate JSON adapter contract
- [x] Health endpoint, Docker setup, CI build, security and source documentation

## Next: data quality and depth
- [ ] Add fixture-based tests for every provider adapter and reconnect edge case
- [ ] Add freshness timers and stale-data thresholds per provider
- [ ] Add configurable watchlists and asset filters
- [ ] Add historical candles and comparison periods
- [ ] Add source-level coverage metadata and regional exchange sessions
- [ ] Add import adapters for open CSV / GeoJSON property datasets
- [ ] Add country-specific public transaction datasets with source-by-source licensing checks
- [ ] Add industrial commodities, macro, rates, bonds, ETFs, and private-market adapters
- [ ] Add currency conversion and cross-feed unit normalization

## Later: meaningful flow intelligence
- [ ] Define a rigorous capital-flow schema: gross flow, net flow, unit, interval, market, and methodology
- [ ] Integrate validated fund-flow / exchange-flow / transaction-flow datasets
- [ ] Add a time-aligned global flow graph with uncertainty and source coverage
- [ ] Add historical replay, alert rules, saved dashboards, and exportable research views
- [ ] Add accessibility review, browser performance tests, and deployment hardening

A roadmap checkbox is only marked complete when the implementation and its verification exist in the repository.
