import assert from "node:assert/strict";
import test from "node:test";
import { aggregateCryptoVolume, averagePercentChange, parseBinanceTicker } from "../src/marketMath";
import type { MarketQuote } from "../src/types";

test("normalizes a valid Binance ticker without inventing fields", () => {
  const quote = parseBinanceTicker({
    s: "BTCUSDT",
    c: "67250.50",
    P: "2.5",
    q: "123456789.10",
    E: 1_700_000_000_000
  });

  assert.ok(quote);
  assert.equal(quote.symbol, "BTC");
  assert.equal(quote.name, "Bitcoin");
  assert.equal(quote.price, 67250.5);
  assert.equal(quote.changePct, 2.5);
  assert.equal(quote.volume, 123456789.1);
  assert.equal(quote.timestamp, "2023-11-14T22:13:20.000Z");
  assert.equal(quote.status, "live");
});

test("rejects symbols outside the configured crypto basket", () => {
  assert.equal(parseBinanceTicker({ s: "DOGEUSDT", c: "0.12", P: "1", q: "100" }), null);
});

test("rejects non-positive or malformed prices", () => {
  assert.equal(parseBinanceTicker({ s: "BTCUSDT", c: "NaN", P: "1", q: "100" }), null);
  assert.equal(parseBinanceTicker({ s: "BTCUSDT", c: "0", P: "1", q: "100" }), null);
});

test("aggregates only finite positive quote volume", () => {
  const quotes = [
    { volume: 100 },
    { volume: null },
    { volume: Number.POSITIVE_INFINITY },
    { volume: -5 },
    { volume: 25 }
  ].map((item) => ({ volume: item.volume } as MarketQuote));

  assert.equal(aggregateCryptoVolume(quotes), 125);
});

test("averages known percentage changes and ignores missing observations", () => {
  const quotes = [
    { changePct: 2 },
    { changePct: -1 },
    { changePct: null },
    { changePct: 3 }
  ].map((item) => ({ changePct: item.changePct } as MarketQuote));

  assert.equal(averagePercentChange(quotes), 4 / 3);
});

test("returns null when no percentage changes are known", () => {
  assert.equal(averagePercentChange([{ changePct: null } as MarketQuote]), null);
});
