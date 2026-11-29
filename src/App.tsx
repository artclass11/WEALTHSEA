import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useMarketData } from "./useMarketData";
import type { FeedStatus, MarketQuote } from "./types";
import { aggregateCryptoVolume, averagePercentChange } from "./marketMath";

type Tab = "Overview" | "Markets" | "Data feeds";

function formatPrice(value: number | null, currency = "USD") {
  if (value === null || !Number.isFinite(value)) return "—";
  const digits = value >= 1_000 ? 2 : value >= 1 ? 2 : 4;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

function formatCompact(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value);
}

function formatTime(value: string | null) {
  if (!value) return "Waiting for first observation";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Timestamp unavailable";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function statusLabel(status: FeedStatus) {
  switch (status) {
    case "live": return "LIVE";
    case "connected": return "CONNECTED";
    case "reference": return "REFERENCE";
    case "needs-config": return "NEEDS SOURCE";
    case "connecting": return "CONNECTING";
    case "offline": return "OFFLINE";
  }
}

function StatusPill({ status }: { status: FeedStatus }) {
  return <span className={"status-pill status-" + status}><i />{statusLabel(status)}</span>;
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="change muted">—</span>;
  return <span className={"change " + (value >= 0 ? "positive" : "negative")}>
    {value >= 0 ? "+" : ""}{value.toFixed(2)}%
  </span>;
}

function Header({ activeTab, onTab, liveCount }: { activeTab: Tab; onTab: (tab: Tab) => void; liveCount: number }) {
  const tabs: Tab[] = ["Overview", "Markets", "Data feeds"];
  return <header className="topbar">
    <div className="brand-lockup">
      <div className="brand-mark"><span /><span /><span /></div>
      <div>
        <div className="brand-name">WEALTH<span>SEA</span></div>
        <div className="brand-caption">GLOBAL MARKET OBSERVATORY</div>
      </div>
    </div>
    <nav className="main-nav" aria-label="Main navigation">
      {tabs.map((tab) => <button key={tab} className={activeTab === tab ? "nav-link active" : "nav-link"} onClick={() => onTab(tab)}>{tab}</button>)}
    </nav>
    <div className="topbar-right">
      <span className="system-state"><span className="system-dot" />{liveCount} LIVE FEED{liveCount === 1 ? "" : "S"}</span>
      <a className="github-link" href="https://github.com/artclass11/WEALTHSEA" target="_blank" rel="noreferrer" aria-label="WEALTHSEA GitHub repository">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.31-3.76-1.31-.51-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.02.75 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" /></svg>
      </a>
    </div>
  </header>;
}

function FlowIllustration({ liveCrypto, cryptoStatus, equityStatus, fxStatus, propertyStatus, commodityStatus, turnover, activityStrength }: { liveCrypto: number; cryptoStatus: FeedStatus; equityStatus: FeedStatus; fxStatus: FeedStatus; propertyStatus: FeedStatus; commodityStatus: FeedStatus; turnover: number; activityStrength: number }) {
  return <div className="flow-stage">
    <div className="stage-topline"><span>NETWORK VIEW</span><span className="stage-coordinates">SELECTED CRYPTO PAIRS · 24H QUOTE VOLUME ≈ {formatCompact(turnover)} USDT</span></div>
    <svg className="flow-svg" viewBox="0 0 820 390" role="img" aria-label="Animated network connecting stock, crypto, foreign exchange, property and commodity markets">
      <defs>
        <linearGradient id="flowA" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#59e3ba" stopOpacity=".08" /><stop offset="55%" stopColor="#5bd9d1" stopOpacity=".8" /><stop offset="100%" stopColor="#6d8fff" stopOpacity=".18" /></linearGradient>
        <linearGradient id="flowB" x1="100%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor="#82a2ff" stopOpacity=".1" /><stop offset="50%" stopColor="#5ce3be" stopOpacity=".75" /><stop offset="100%" stopColor="#d3a6ff" stopOpacity=".1" /></linearGradient>
        <radialGradient id="coreGlow"><stop offset="0%" stopColor="#62e5c1" stopOpacity=".24" /><stop offset="100%" stopColor="#62e5c1" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="414" cy="194" r="152" fill="url(#coreGlow)" />
      <g className="orbit orbit-one"><ellipse cx="414" cy="194" rx="170" ry="76" /></g>
      <g className="orbit orbit-two"><ellipse cx="414" cy="194" rx="266" ry="124" /></g>
      <g className="orbit orbit-three"><ellipse cx="414" cy="194" rx="355" ry="166" /></g>
      <g className="flow-lines" style={{ strokeWidth: 1 + activityStrength * 1.8, opacity: 0.22 + activityStrength * 0.78 } as CSSProperties}>
        <path d="M126 84 C225 82 260 152 382 184" stroke="url(#flowA)" />
        <path d="M690 72 C585 76 555 145 447 181" stroke="url(#flowB)" />
        <path d="M102 302 C216 303 284 238 383 207" stroke="url(#flowB)" />
        <path d="M696 306 C592 300 538 239 445 208" stroke="url(#flowA)" />
        <path d="M410 20 C407 75 408 104 410 151" stroke="url(#flowA)" />
        <path d="M410 367 C410 316 411 278 414 235" stroke="url(#flowB)" />
      </g>
      <g className="particles">
        <circle cx="210" cy="103" r="2.7"><animate attributeName="opacity" values=".1;1;.1" dur="3.3s" repeatCount="indefinite" /></circle>
        <circle cx="616" cy="95" r="2.5"><animate attributeName="opacity" values="1;.1;1" dur="4.1s" repeatCount="indefinite" /></circle>
        <circle cx="236" cy="277" r="2.4"><animate attributeName="opacity" values=".15;1;.15" dur="3.8s" repeatCount="indefinite" /></circle>
        <circle cx="590" cy="278" r="3"><animate attributeName="opacity" values="1;.1;1" dur="4.5s" repeatCount="indefinite" /></circle>
        <circle cx="409" cy="84" r="2.5"><animate attributeName="opacity" values=".1;1;.1" dur="2.7s" repeatCount="indefinite" /></circle>
        <circle cx="412" cy="310" r="2.4"><animate attributeName="opacity" values="1;.1;1" dur="3.7s" repeatCount="indefinite" /></circle>
      </g>
      <circle className="core-ring" cx="414" cy="194" r="53" />
      <circle className="core-ring inner" cx="414" cy="194" r="39" />
    </svg>
    <div className="core-label">
      <span className="core-kicker">MARKET PULSE</span>
      <strong>WEALTH<span>SEA</span></strong>
      <small>{liveCrypto} streams · {formatCompact(turnover)} USDT 24h</small>
    </div>
    <div className="network-node node-stocks"><span className="node-glyph">↗</span><span className="node-name">EQUITIES</span><StatusPill status={equityStatus} /></div>
    <div className="network-node node-crypto"><span className="node-glyph">◈</span><span className="node-name">CRYPTO</span><StatusPill status={cryptoStatus} /></div>
    <div className="network-node node-fx"><span className="node-glyph">⇄</span><span className="node-name">FX MARKETS</span><StatusPill status={fxStatus} /></div>
    <div className="network-node node-property"><span className="node-glyph">⌂</span><span className="node-name">PROPERTY</span><StatusPill status={propertyStatus} /></div>
    <div className="network-node node-commodities"><span className="node-glyph">◌</span><span className="node-name">COMMODITIES</span><StatusPill status={commodityStatus} /></div>
  </div>;
}

function QuoteRow({ quote, currency = "USD" }: { quote: MarketQuote; currency?: string }) {
  return <div className="quote-row">
    <div className="quote-identity"><span className={"asset-avatar asset-" + quote.symbol.toLowerCase()}>{quote.symbol.slice(0, 1)}</span><div><strong>{quote.name}</strong><small>{quote.symbol}</small></div></div>
    <div className="quote-numbers"><strong>{formatPrice(quote.price, currency)}</strong><Change value={quote.changePct} /></div>
  </div>;
}

function AssetCard({ title, eyebrow, status, children, footnote, icon }: {
  title: string; eyebrow: string; status: FeedStatus; children: ReactNode; footnote: string; icon: string;
}) {
  return <section className="asset-card">
    <div className="card-heading">
      <div className="card-title-wrap"><span className="card-icon">{icon}</span><div><span className="eyebrow">{eyebrow}</span><h3>{title}</h3></div></div>
      <StatusPill status={status} />
    </div>
    <div className="card-content">{children}</div>
    <div className="card-footnote">{footnote}</div>
  </section>;
}

function Overview({ data }: { data: ReturnType<typeof useMarketData> }) {
  const liveCrypto = data.cryptoQuotes.filter((item) => item.price !== null).length;
  const totalCryptoVolume = aggregateCryptoVolume(data.cryptoQuotes);
  const activityStrength = Math.min(1, Math.max(0, Math.log10(totalCryptoVolume + 1) / 12));
  const liveFeeds = Number(data.cryptoStatus === "live") + Number(data.equityStatus === "live");
  const averageMove = averagePercentChange(data.cryptoQuotes);

  return <>
    <section className="hero-section">
      <div className="hero-copy">
        <div className="section-eyebrow"><span className="eyebrow-line" /> A DIFFERENT VIEW OF THE WORLD'S MARKETS</div>
        <h1>Follow the pulse<br /><em>of global wealth.</em></h1>
        <p>One living picture of market activity across assets, exchanges, currencies and economies.</p>
        <div className="hero-actions"><span className="live-indicator"><i /> STREAMING DATA</span><span className="hero-separator" /> <span className="hero-note">Open source · Self-hostable</span></div>
      </div>
      <div className="hero-aside">
        <div className="micro-label">CRYPTO BASKET · 24H MOVE</div>
        <div className={"hero-change " + (averageMove === null ? "" : averageMove >= 0 ? "positive" : "negative")}>
          {averageMove === null ? "—" : (averageMove >= 0 ? "+" : "") + averageMove.toFixed(2) + "%"}
        </div>
        <div className="micro-copy">{averageMove === null ? "Waiting for market observations" : "Simple average of connected crypto tickers · not market-weighted"}</div>
        <div className="hero-mini-stats"><div><strong>{liveCrypto}/5</strong><span>CRYPTO PAIRS</span></div><div><strong>{liveFeeds}/2</strong><span>LIVE STREAMS</span></div></div>
      </div>
    </section>

    <section className="visual-section">
      <div className="section-heading">
        <div><span className="eyebrow">THE BIG PICTURE</span><h2>Markets, connected.</h2></div>
        <span className="section-note">Illustrative activity network <span>01 / 04</span></span>
      </div>
      <FlowIllustration liveCrypto={liveCrypto} cryptoStatus={data.cryptoStatus} equityStatus={data.equityStatus} fxStatus={data.fxStatus} propertyStatus={data.property.status} commodityStatus={data.metalStatus} turnover={totalCryptoVolume} activityStrength={activityStrength} />
      <div className="flow-disclaimer"><span className="info-mark">i</span><span>Streams show connected market observations and activity — not verified net capital inflows or outflows. Line movement is illustrative.</span></div>
    </section>

    <section className="market-section">
      <div className="section-heading">
        <div><span className="eyebrow">LIVE MARKET SNAPSHOT</span><h2>Across the asset spectrum.</h2></div>
        <span className="section-note">Source and cadence shown on every feed</span>
      </div>
      <div className="asset-grid">
        <AssetCard title="Digital assets" eyebrow="01 / CRYPTO" status={data.cryptoStatus} icon="◈" footnote="Binance · public 24h ticker stream · quote volume in USDT">
          {data.cryptoQuotes.slice(0, 4).map((quote) => <QuoteRow key={quote.symbol} quote={quote} />)}
        </AssetCard>
        <AssetCard title="Public equities" eyebrow="02 / STOCKS & ETFS" status={data.equityStatus} icon="↗" footnote={data.equityMessage}>
          {data.equityQuotes.length ? data.equityQuotes.slice(0, 4).map((quote) => <QuoteRow key={quote.symbol} quote={quote} />) :
            <div className="empty-feed"><strong>Equities stream not connected</strong><span>Connect Alpaca IEX credentials on the server to receive US trade updates.</span></div>}
        </AssetCard>
        <AssetCard title="Foreign exchange" eyebrow="03 / CURRENCIES" status={data.fxStatus} icon="⇄" footnote="Frankfurter v2 · reference rates, not live dealing prices">
          {data.fxRates.length ? data.fxRates.map((rate) => <div className="fx-row" key={rate.quote}><div><strong>EUR / {rate.quote}</strong><small>Rate date · {rate.date}</small></div><strong>{rate.rate.toFixed(4)}</strong></div>) :
            <div className="empty-feed"><strong>Loading reference rates</strong><span>{data.fxMessage}</span></div>}
        </AssetCard>
        <AssetCard title="Precious metals" eyebrow="05 / COMMODITIES" status={data.metalStatus} icon="◌" footnote="Frankfurter v2 · reference values in USD per troy ounce">
          {data.metalRates.length ? data.metalRates.map((rate) => <div className="fx-row" key={rate.base}>
            <div><strong>{rate.base.toUpperCase()} / {rate.quote.toUpperCase()}</strong><small>Reference date · {rate.date}</small></div>
            <strong>{formatPrice(rate.rate, rate.quote)}</strong>
          </div>) : <div className="empty-feed"><strong>Precious-metal rates unavailable</strong><span>{data.metalMessage}</span></div>}
        </AssetCard>
        <AssetCard title="Real estate" eyebrow="04 / PROPERTY" status={data.property.status} icon="⌂" footnote={data.property.source ? data.property.source : data.property.message}>
          {data.property.items.length ? <div className="property-items">
            {data.property.items.slice(0, 3).map((item) => <div className="fx-row" key={item.id}>
              <div><strong>{item.label}</strong><small>{item.region} · {new Date(item.observedAt).toLocaleDateString()}</small></div>
              <a href={item.url} target="_blank" rel="noreferrer">{formatPrice(item.price, item.currency)}</a>
            </div>)}
          </div> : <div className="property-placeholder">
            <div className="property-figure"><span>—</span><small>RECORDS RECEIVED</small></div>
            <p>{data.property.status === "connected" ? "Property source connected, but no valid records were returned." : "Property is local by nature. Connect a licensed or open regional dataset to see verified listings or transactions."}</p>
          </div>}
        </AssetCard>
      </div>
    </section>

    <section className="bottom-note">
      <div className="bottom-note-icon">✳</div><div><strong>Beyond the ticker.</strong><p>WEALTHSEA is being built to connect markets, macro indicators, commodities, bonds, funds, property transactions and other real-world signals — with provenance and timing kept visible.</p></div>
      <span className="roadmap-link">ROADMAP / 2026</span>
    </section>
  </>;
}

function Markets({ data }: { data: ReturnType<typeof useMarketData> }) {
  const rows = [...data.cryptoQuotes, ...data.equityQuotes];
  return <section className="page-section">
    <div className="page-intro"><span className="eyebrow">MARKET DIRECTORY</span><h1>Market <em>tape.</em></h1><p>Live observations, source by source. A blank value means no observation has arrived; it is never filled with demo pricing.</p></div>
    <div className="table-card">
      <div className="table-top"><div><span className="eyebrow">STREAMING ASSETS</span><h2>Digital assets & equities</h2></div><span className="table-count">{rows.length} INSTRUMENTS TRACKED</span></div>
      <div className="market-table">
        <div className="table-head"><span>INSTRUMENT</span><span>LAST PRICE</span><span>24H CHANGE</span><span>OBSERVED</span><span>SOURCE</span></div>
        {rows.map((quote) => <div className="table-row" key={quote.symbol}>
          <div className="table-asset"><span className="asset-avatar">{quote.symbol.slice(0, 1)}</span><div><strong>{quote.name}</strong><small>{quote.symbol}</small></div></div>
          <strong>{formatPrice(quote.price)}</strong><Change value={quote.changePct} />
          <span className="table-time">{formatTime(quote.timestamp)}</span><span className="table-source">{quote.source}</span>
        </div>)}
      </div>
    </div>
    <div className="table-card fx-table-card">
      <div className="table-top"><div><span className="eyebrow">REFERENCE MARKET</span><h2>FX observations</h2></div><StatusPill status={data.fxStatus} /></div>
      <div className="market-table fx-market-table">
        <div className="table-head"><span>PAIR</span><span>REFERENCE RATE</span><span>BASE</span><span>OBSERVATION DATE</span><span>PROVIDER</span></div>
        {data.fxRates.map((rate) => <div className="table-row" key={rate.quote}>
          <div className="table-asset"><span className="asset-avatar">⇄</span><div><strong>EUR / {rate.quote}</strong><small>Foreign exchange</small></div></div>
          <strong>{rate.rate.toFixed(5)}</strong><span>EUR</span><span className="table-time">{rate.date}</span><span className="table-source">Frankfurter v2</span>
        </div>)}
      </div>
    </div>
  </section>;
}

function DataFeeds({ data }: { data: ReturnType<typeof useMarketData> }) {
  const feedItems = [
    { name: "Crypto market stream", provider: "Binance public WebSocket", status: data.cryptoStatus, cadence: "Streaming · rolling 24-hour ticker", detail: "No key required for the selected public market streams. Regional availability and provider terms apply.", endpoint: "wss://stream.binance.com:9443" },
    { name: "US equities", provider: "Alpaca IEX Market Data", status: data.equityStatus, cadence: "Streaming · last-trade observations", detail: data.equityMessage + ". Credentials are stored on the server, never in the browser.", endpoint: "wss://stream.data.alpaca.markets/v2/iex" },
    { name: "Foreign exchange", provider: "Frankfurter v2", status: data.fxStatus, cadence: "Reference · typically daily / multiple daily publications", detail: data.fxMessage + ". These are not executable intraday quotes.", endpoint: "https://api.frankfurter.dev/v2/rates" },
    { name: "Precious metals", provider: "Frankfurter v2", status: data.metalStatus, cadence: "Reference · source publication cadence", detail: data.metalMessage + ". Values are not executable spot quotes.", endpoint: "https://api.frankfurter.dev/v2/rate/xau/usd" },
    { name: "Real estate", provider: data.property.source ?? "User-configured regional adapter", status: data.property.status, cadence: "Source-dependent · listing or transaction events", detail: data.property.message + ". Coverage and rights must be verified for each jurisdiction.", endpoint: "/api/property-feed" },
    { name: "Commodities, bonds & macro", provider: "Adapter roadmap", status: "needs-config" as FeedStatus, cadence: "Not connected in this build", detail: "Planned adapters will be added only with documented source, frequency, units and licensing.", endpoint: "—" }
  ];
  return <section className="page-section">
    <div className="page-intro"><span className="eyebrow">TRANSPARENCY LAYER</span><h1>Know your <em>source.</em></h1><p>Every feed has a status, a provider, a cadence, and a known limitation. This is the foundation of trustworthy market visualization.</p></div>
    <div className="feed-list">
      {feedItems.map((item, index) => <article className="feed-row" key={item.name}>
        <div className="feed-number">0{index + 1}</div><div className="feed-info"><h3>{item.name}</h3><span>{item.provider}</span><p>{item.detail}</p></div>
        <div className="feed-cadence"><span className="eyebrow">UPDATE CADENCE</span><strong>{item.cadence}</strong><small>{item.endpoint}</small></div>
        <StatusPill status={item.status} />
      </article>)}
    </div>
    <div className="source-principle"><span>THE WEALTHSEA RULE</span><p>Never invent a quote, never hide a stale feed, never call trading volume “net inflow”, and never compare values until their currency, unit and time period are normalized.</p></div>
  </section>;
}

export default function App() {
  const data = useMarketData();
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1_000);
    return () => clearInterval(timer);
  }, []);

  const liveCount = useMemo(() => Number(data.cryptoStatus === "live") + Number(data.equityStatus === "live"), [data.cryptoStatus, data.equityStatus]);

  return <div className="app-shell">
    <div className="background-grid" />
    <Header activeTab={activeTab} onTab={setActiveTab} liveCount={liveCount} />
    <main>
      {activeTab === "Overview" && <Overview data={data} />}
      {activeTab === "Markets" && <Markets data={data} />}
      {activeTab === "Data feeds" && <DataFeeds data={data} />}
    </main>
    <footer className="site-footer">
      <div className="footer-brand">WEALTH<span>SEA</span></div>
      <span>OPEN SOURCE MARKET OBSERVATORY</span>
      <span>LOCAL TIME · {clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
      <span className="footer-disclaimer">INFORMATION ONLY · NOT FINANCIAL ADVICE</span>
    </footer>
  </div>;
}
