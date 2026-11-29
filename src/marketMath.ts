import type { MarketQuote } from "./types";

export const CRYPTO_ASSETS = [
  { symbol: "BTCUSDT", name: "Bitcoin", short: "BTC" },
  { symbol: "ETHUSDT", name: "Ethereum", short: "ETH" },
  { symbol: "SOLUSDT", name: "Solana", short: "SOL" },
  { symbol: "BNBUSDT", name: "BNB", short: "BNB" },
  { symbol: "XRPUSDT", name: "XRP", short: "XRP" }
] as const;

export function parseBinanceTicker(tick: Record<string, unknown>, observedAt = Date.now()): MarketQuote | null {
  const rawSymbol = tick.s;
  if (typeof rawSymbol !== "string") return null;
  const asset = CRYPTO_ASSETS.find((item) => item.symbol === rawSymbol.toUpperCase());
  if (!asset) return null;

  const price = Number(tick.c);
  if (!Number.isFinite(price) || price <= 0) return null;

  const change = Number(tick.P);
  const volume = Number(tick.q);
  const eventTime = typeof tick.E === "number" && Number.isFinite(tick.E) ? tick.E : observedAt;

  return {
    symbol: asset.short,
    name: asset.name,
    price,
    changePct: Number.isFinite(change) ? change : null,
    volume: Number.isFinite(volume) && volume >= 0 ? volume : null,
    timestamp: new Date(eventTime).toISOString(),
    source: "Binance · 24h ticker",
    status: "live"
  };
}

export function aggregateCryptoVolume(quotes: MarketQuote[]): number {
  return quotes.reduce((total, quote) => {
    return total + (quote.volume !== null && Number.isFinite(quote.volume) && quote.volume > 0 ? quote.volume : 0);
  }, 0);
}

export function averagePercentChange(quotes: MarketQuote[]): number | null {
  const values = quotes
    .map((quote) => quote.changePct)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}
