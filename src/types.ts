export type FeedStatus = "live" | "connected" | "reference" | "needs-config" | "connecting" | "offline";

export interface MarketQuote {
  symbol: string;
  name: string;
  price: number | null;
  changePct: number | null;
  volume: number | null;
  lastSize?: number | null;
  timestamp: string | null;
  source: string;
  status: FeedStatus;
}

export interface FxRate {
  date: string;
  base: string;
  quote: string;
  rate: number;
}

export interface PropertyFeedState {
  status: FeedStatus;
  source: string | null;
  itemCount: number;
  message: string;
  refreshedAt: string | null;
  items: PropertyRecord[];
}


export interface PropertyRecord {
  id: string;
  label: string;
  price: number;
  currency: string;
  region: string;
  observedAt: string;
  url: string;
}
