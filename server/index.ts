import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";
import WebSocket, { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT ?? 3001);
const API_KEY = process.env.ALPACA_API_KEY ?? "";
const API_SECRET = process.env.ALPACA_SECRET_KEY ?? "";
const SYMBOLS = (process.env.ALPACA_SYMBOLS ?? "AAPL,MSFT,NVDA,SPY,QQQ")
  .split(",").map((symbol) => symbol.trim().toUpperCase()).filter(Boolean).slice(0, 30);
const PROPERTY_URL = process.env.WEALTHSEA_PROPERTY_FEED_URL ?? "";
const PROPERTY_TOKEN = process.env.WEALTHSEA_PROPERTY_FEED_TOKEN ?? "";

type StockTick = {
  symbol: string;
  price: number;
  lastSize: number;
  timestamp: string;
  source: string;
};

const clients = new Set<WebSocket>();
const latestStocks = new Map<string, StockTick>();
const serverStatus = {
  equities: API_KEY && API_SECRET ? "connecting" : "needs-config",
  equitiesMessage: API_KEY && API_SECRET ? "Connecting to Alpaca IEX" : "Add Alpaca credentials on the server to enable equities"
};

let upstream: WebSocket | undefined;
let reconnectTimer: NodeJS.Timeout | undefined;
let retryDelay = 1_000;
let stopping = false;
let lastEquityTradeAt = 0;
const equityFreshnessTimer = setInterval(() => {
  if (serverStatus.equities === "live" && lastEquityTradeAt > 0 && Date.now() - lastEquityTradeAt > 120_000) {
    serverStatus.equities = "connected";
    serverStatus.equitiesMessage = "Authenticated · waiting for the next trade";
    publishStatus();
  }
}, 30_000);


type PropertyRecord = {
  id: string;
  label: string;
  price: number;
  currency: string;
  region: string;
  observedAt: string;
  url: string;
};

function normalizePropertyItem(value: unknown): PropertyRecord | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || typeof item.label !== "string" ||
      typeof item.currency !== "string" || typeof item.region !== "string" ||
      typeof item.observedAt !== "string" || typeof item.url !== "string") return null;

  const price = typeof item.price === "number" ? item.price : Number.NaN;
  const currency = item.currency.toUpperCase();
  const observed = new Date(item.observedAt);
  let link: URL;
  try {
    link = new URL(item.url);
  } catch {
    return null;
  }

  if (!item.id.trim() || !item.label.trim() || !item.region.trim() ||
      !Number.isFinite(price) || price < 0 || !/^[A-Z]{3}$/.test(currency) ||
      !Number.isFinite(observed.getTime()) || !["http:", "https:"].includes(link.protocol)) return null;

  return {
    id: item.id,
    label: item.label,
    price,
    currency,
    region: item.region,
    observedAt: observed.toISOString(),
    url: link.toString()
  };
}

function send(client: WebSocket, payload: unknown) {
  if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(payload));
}

function broadcast(payload: unknown) {
  for (const client of clients) send(client, payload);
}

function publishStatus() {
  broadcast({ type: "status", assetClass: "equities", status: serverStatus.equities, message: serverStatus.equitiesMessage });
}

function connectAlpaca() {
  if (stopping || !API_KEY || !API_SECRET) return;

  serverStatus.equities = "connecting";
  serverStatus.equitiesMessage = "Connecting to Alpaca IEX";
  publishStatus();

  const socket = new WebSocket("wss://stream.data.alpaca.markets/v2/iex");
  upstream = socket;

  socket.on("open", () => {
    socket.send(JSON.stringify({ action: "auth", key: API_KEY, secret: API_SECRET }));
  });

  socket.on("message", (raw) => {
    let events: unknown;
    try {
      events = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!Array.isArray(events)) return;

    for (const item of events) {
      if (!item || typeof item !== "object") continue;
      const event = item as Record<string, unknown>;

      if (event.T === "success" && event.msg === "authenticated") {
        serverStatus.equities = "connected";
        serverStatus.equitiesMessage = "Authenticated · Alpaca IEX · awaiting trades";
        publishStatus();
        socket.send(JSON.stringify({ action: "subscribe", trades: SYMBOLS }));
        retryDelay = 1_000;
        continue;
      }

      if (event.T === "error") {
        serverStatus.equities = "offline";
        serverStatus.equitiesMessage = String(event.msg ?? "Provider error");
        publishStatus();
        continue;
      }

      if (event.T === "t" && typeof event.S === "string" && typeof event.p === "number") {
        lastEquityTradeAt = Date.now();
        if (serverStatus.equities !== "live") {
          serverStatus.equities = "live";
          serverStatus.equitiesMessage = "Recent trade received · Alpaca IEX";
          publishStatus();
        }
        const tick: StockTick = {
          symbol: event.S,
          price: event.p,
          lastSize: typeof event.s === "number" ? event.s : 0,
          timestamp: typeof event.t === "string" ? event.t : new Date().toISOString(),
          source: "Alpaca IEX"
        };
        latestStocks.set(tick.symbol, tick);
        broadcast({ type: "stock", data: tick });
      }
    }
  });

  socket.on("error", () => {
    serverStatus.equities = "offline";
    serverStatus.equitiesMessage = "Equities stream connection error";
    publishStatus();
  });

  socket.on("close", () => {
    if (upstream === socket) upstream = undefined;
    if (stopping) return;
    serverStatus.equities = "offline";
    serverStatus.equitiesMessage = "Equities stream disconnected; retrying";
    publishStatus();
    reconnectTimer = setTimeout(connectAlpaca, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 30_000);
  });
}

function json(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*"
  });
  response.end(JSON.stringify(body));
}

async function propertyFeed(response: ServerResponse) {
  if (!PROPERTY_URL) {
    json(response, 200, {
      configured: false,
      status: "needs-config",
      message: "No property data source is configured. Add a jurisdiction-approved open dataset or licensed provider endpoint on the server."
    });
    return;
  }

  try {
    const headers: Record<string, string> = { accept: "application/json" };
    if (PROPERTY_TOKEN) headers.authorization = "Bearer " + PROPERTY_TOKEN;
    const upstreamResponse = await fetch(PROPERTY_URL, { headers, signal: AbortSignal.timeout(8_000) });
    if (!upstreamResponse.ok) {
      json(response, 502, { configured: true, status: "offline", message: "Property source returned HTTP " + upstreamResponse.status });
      return;
    }
    const payload = await upstreamResponse.json() as { source?: string; items?: unknown[] };
    if (!payload || !Array.isArray(payload.items)) {
      json(response, 502, { configured: true, status: "offline", message: "Property feed must return an items array" });
      return;
    }
    const items: PropertyRecord[] = [];
    for (const rawItem of payload.items.slice(0, 100)) {
      const normalized = normalizePropertyItem(rawItem);
      if (normalized) items.push(normalized);
    }
    json(response, 200, {
      configured: true,
      status: "connected",
      source: payload.source ?? "Configured property source",
      refreshedAt: new Date().toISOString(),
      itemCount: items.length,
      message: items.length ? "Property records received from configured source" : "Endpoint reachable; no valid property records returned",
      items
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown property feed error";
    json(response, 502, { configured: true, status: "offline", message });
  }
}

const mimeTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2"
};

async function staticFile(request: IncomingMessage, response: ServerResponse, pathname: string) {
  const dist = resolve(process.cwd(), "dist");
  const requested = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  const file = resolve(dist, requested);
  if (file !== dist && !file.startsWith(dist + sep)) {
    json(response, 403, { error: "Forbidden" });
    return;
  }
  try {
    const fileStat = await stat(file);
    if (!fileStat.isFile()) throw new Error("Not a file");
    response.writeHead(200, {
      "content-type": mimeTypes[extname(file)] ?? "application/octet-stream",
      "cache-control": file.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable"
    });
    createReadStream(file).pipe(response);
  } catch {
    if (pathname.startsWith("/assets/") || extname(pathname)) {
      json(response, 404, { error: "Not found" });
      return;
    }
    const index = resolve(dist, "index.html");
    try {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" });
      createReadStream(index).pipe(response);
    } catch {
      json(response, 404, { error: "Build the frontend with npm run build first" });
    }
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");

  if (request.method === "GET" && url.pathname === "/api/health") {
    json(response, 200, {
      name: "WEALTHSEA API",
      status: "ok",
      timestamp: new Date().toISOString(),
      feeds: {
        crypto: { status: "client-websocket", provider: "Binance public market streams" },
        forex: { status: "reference", provider: "Frankfurter v2" },
        equities: { status: serverStatus.equities, provider: "Alpaca IEX", message: serverStatus.equitiesMessage },
        realEstate: { status: PROPERTY_URL ? "connected" : "needs-config", provider: "User-configured source" }
      }
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/property-feed") {
    await propertyFeed(response);
    return;
  }

  if (process.env.NODE_ENV === "production" && request.method === "GET") {
    await staticFile(request, response, url.pathname);
    return;
  }

  json(response, 404, { error: "Not found" });
});

const webSockets = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  if (pathname !== "/ws/markets") {
    socket.destroy();
    return;
  }
  webSockets.handleUpgrade(request, socket, head, (client) => {
    webSockets.emit("connection", client, request);
  });
});

webSockets.on("connection", (client) => {
  clients.add(client);
  send(client, {
    type: "status",
    assetClass: "equities",
    status: serverStatus.equities,
    message: serverStatus.equitiesMessage
  });
  for (const tick of latestStocks.values()) send(client, { type: "stock", data: tick });
  client.on("close", () => clients.delete(client));
});

server.listen(PORT, () => {
  console.log("WEALTHSEA API listening on http://localhost:" + PORT);
  connectAlpaca();
});

function shutdown() {
  stopping = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  clearInterval(equityFreshnessTimer);
  upstream?.close();
  for (const client of clients) client.close();
  server.close();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
