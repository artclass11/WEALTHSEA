import { useEffect, useState } from "react";
import type { FeedStatus, FxRate, MarketQuote, PropertyFeedState } from "./types";
import { CRYPTO_ASSETS, parseBinanceTicker } from "./marketMath";

const EQUITY_NAMES: Record<string, string> = {
  AAPL: "Apple",
  MSFT: "Microsoft",
  NVDA: "NVIDIA",
  SPY: "S&P 500 ETF",
  QQQ: "Nasdaq 100 ETF"
};

const STREAMS = CRYPTO_ASSETS.map((item) => item.symbol.toLowerCase() + "@ticker").join("/");
const BINANCE_URL = "wss://stream.binance.com:9443/stream?streams=" + STREAMS;

export function useMarketData() {
  const [cryptoQuotes, setCryptoQuotes] = useState<MarketQuote[]>(
    CRYPTO_ASSETS.map((item) => ({
      symbol: item.short,
      name: item.name,
      price: null,
      changePct: null,
      volume: null,
      timestamp: null,
      source: "Binance public stream",
      status: "connecting"
    }))
  );
  const [cryptoStatus, setCryptoStatus] = useState<FeedStatus>("connecting");
  const [equityQuotes, setEquityQuotes] = useState<MarketQuote[]>([]);
  const [equityStatus, setEquityStatus] = useState<FeedStatus>("needs-config");
  const [equityMessage, setEquityMessage] = useState("Add Alpaca credentials on the server to enable equities");
  const [fxRates, setFxRates] = useState<FxRate[]>([]);
  const [fxStatus, setFxStatus] = useState<FeedStatus>("connecting");
  const [fxMessage, setFxMessage] = useState("Loading reference rates");
  const [property, setProperty] = useState<PropertyFeedState>({
    status: "needs-config",
    source: null,
    itemCount: 0,
    message: "No property data source configured",
    refreshedAt: null
  });

  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 1_000;
    let lastMessageAt = Date.now();

    const freshnessTimer = setInterval(() => {
      if (Date.now() - lastMessageAt > 30_000) setCryptoStatus("offline");
    }, 5_000);

    const connect = () => {
      if (stopped) return;
      setCryptoStatus("connecting");
      socket = new WebSocket(BINANCE_URL);

      socket.onopen = () => {
        retryDelay = 1_000;
        lastMessageAt = Date.now();
      };

      socket.onmessage = (event) => {
        lastMessageAt = Date.now();
        try {
          const message = JSON.parse(String(event.data)) as { data?: Record<string, unknown> };
          const quote = message.data ? parseBinanceTicker(message.data) : null;
          if (!quote) return;
          setCryptoStatus("live");
          setCryptoQuotes((current) => current.map((item) => item.symbol === quote.symbol ? quote : item));
        } catch {
          setCryptoStatus("offline");
        }
      };

      socket.onerror = () => setCryptoStatus("offline");
      socket.onclose = () => {
        if (stopped) return;
        setCryptoStatus("offline");
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30_000);
      };
    };

    connect();
    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      clearInterval(freshnessTimer);
      socket?.close();
    };
  }, []);

  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (stopped) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(protocol + "//" + window.location.host + "/ws/markets");

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as {
            type?: string;
            status?: FeedStatus;
            message?: string;
            data?: { symbol?: string; price?: number; lastSize?: number; timestamp?: string; source?: string };
          };

          if (message.type === "status") {
            setEquityStatus(message.status ?? "offline");
            setEquityMessage(message.message ?? "Equities stream status unavailable");
            return;
          }

          if (message.type === "stock" && message.data?.symbol && typeof message.data.price === "number") {
            const tick = message.data;
            setEquityStatus("live");
            setEquityQuotes((current) => {
              const next: MarketQuote = {
                symbol: tick.symbol ?? "—",
                name: EQUITY_NAMES[tick.symbol ?? ""] ?? tick.symbol ?? "Equity",
                price: tick.price ?? null,
                changePct: null,
                volume: null,
                lastSize: tick.lastSize ?? null,
                timestamp: tick.timestamp ?? new Date().toISOString(),
                source: tick.source ?? "Alpaca IEX",
                status: "live"
              };
              const existing = current.findIndex((item) => item.symbol === next.symbol);
              if (existing < 0) return [...current, next].sort((a, b) => a.symbol.localeCompare(b.symbol));
              return current.map((item) => item.symbol === next.symbol ? next : item);
            });
          }
        } catch {
          setEquityStatus("offline");
        }
      };

      socket.onerror = () => setEquityStatus("offline");
      socket.onclose = () => {
        if (stopped) return;
        setEquityStatus((current) => current === "needs-config" ? current : "offline");
        retryTimer = setTimeout(connect, 5_000);
      };
    };

    connect();
    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      socket?.close();
    };
  }, []);

  useEffect(() => {
    let stopped = false;
    let interval: ReturnType<typeof setInterval> | undefined;

    const loadRates = async () => {
      try {
        const response = await fetch("https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD,GBP,CHF,JPY");
        if (!response.ok) throw new Error("Frankfurter HTTP " + response.status);
        const rows = await response.json() as FxRate[];
        if (stopped) return;
        setFxRates(Array.isArray(rows) ? rows : []);
        setFxStatus("reference");
        setFxMessage("Reference rates · source publication cadence");
      } catch (error) {
        if (stopped) return;
        setFxStatus("offline");
        setFxMessage(error instanceof Error ? error.message : "FX reference source unavailable");
      }
    };

    void loadRates();
    interval = setInterval(() => void loadRates(), 30 * 60 * 1_000);
    return () => {
      stopped = true;
      if (interval) clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let stopped = false;

    const loadPropertyStatus = async () => {
      try {
        const response = await fetch("/api/property-feed");
        if (!response.ok) throw new Error("Property feed HTTP " + response.status);
        const payload = await response.json() as {
          configured?: boolean;
          status?: FeedStatus;
          source?: string;
          items?: unknown[];
          message?: string;
          refreshedAt?: string;
        };
        if (stopped) return;
        setProperty({
          status: payload.status ?? (payload.configured ? "live" : "needs-config"),
          source: payload.source ?? null,
          itemCount: Array.isArray(payload.items) ? payload.items.length : 0,
          message: payload.message ?? (payload.configured ? "Property feed connected" : "No property data source configured"),
          refreshedAt: payload.refreshedAt ?? null
        });
      } catch {
        if (!stopped) setProperty((current) => ({ ...current, status: "offline", message: "Property adapter is unavailable" }));
      }
    };

    void loadPropertyStatus();
    const interval = setInterval(() => void loadPropertyStatus(), 60_000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, []);

  return {
    cryptoQuotes,
    cryptoStatus,
    equityQuotes,
    equityStatus,
    equityMessage,
    fxRates,
    fxStatus,
    fxMessage,
    property
  };
}
