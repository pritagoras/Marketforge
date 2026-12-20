import { app } from "electron";

export type TradeGame = "poe1" | "poe2";
export type TradeRateState = { policy: string | null; state: string | null; retryAfterSeconds: number | null; observedAt: string };
export type TradeListing = {
  id: string;
  name: string;
  baseType: string;
  rarity: string;
  price: { amount: number; currency: string } | null;
  seller: string;
  account: string;
  online: boolean;
  itemLevel: number | null;
  mods: string[];
  whisper: string | null;
};
export type TradeSearchResult = {
  game: TradeGame;
  league: string;
  total: number;
  searchId: string;
  tradeUrl: string;
  listings: TradeListing[];
  appliedFilters: { label: string; id: string; value: number | null; source: string }[];
  skippedMods: string[];
  rate: TradeRateState;
};

const ORIGIN = "https://www.pathofexile.com";
const USER_AGENT = "Marketforge/0.3.0 (desktop; https://github.com/pritagoras/Marketforge)";
const dataCache = new Map<string, { expires: number; value: any }>();
let lastRateState: TradeRateState = { policy: null, state: null, retryAfterSeconds: null, observedAt: new Date().toISOString() };
let nextAllowedAt = 0;
let requestQueue = Promise.resolve();

function apiPath(game: TradeGame) { return game === "poe2" ? "/api/trade2" : "/api/trade"; }
function retryAfterSeconds(headers: Headers): number | null {
  const raw = headers.get("retry-after");
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) return seconds;
  const date = Date.parse(raw);
  return Number.isFinite(date) && date > Date.now() ? Math.ceil((date - Date.now()) / 1000) : null;
}
function rateFrom(headers: Headers): TradeRateState {
  const policy = headers.get("x-rate-limit-policy");
  const rules = (headers.get("x-rate-limit-rules") ?? "").split(",").map(value => value.trim()).filter(Boolean);
  const states = rules.map(rule => {
    const value = headers.get("x-rate-limit-" + rule + "-state");
    return value ? rule + "=" + value : null;
  }).filter(Boolean);
  const retry = retryAfterSeconds(headers);
  lastRateState = {
    policy,
    state: states.length ? states.join("; ") : headers.get("x-rate-limit-state"),
    retryAfterSeconds: retry,
    observedAt: new Date().toISOString()
  };
  if (retry) nextAllowedAt = Math.max(nextAllowedAt, Date.now() + retry * 1000);
  return lastRateState;
}
function rateLimitWaitMs(headers: Headers): number {
  const rules = (headers.get("x-rate-limit-rules") ?? "").split(",").map(value => value.trim()).filter(Boolean);
  let waitMs = 0;
  for (const rule of rules) {
    const limits = (headers.get("x-rate-limit-" + rule) ?? "").split(",").map(value => value.trim());
    const states = (headers.get("x-rate-limit-" + rule + "-state") ?? "").split(",").map(value => value.trim());
    for (let index = 0; index < Math.min(limits.length, states.length); index++) {
      const limit = limits[index].split(":").map(Number);
      const state = states[index].split(":").map(Number);
      if (limit.length < 3 || state.length < 2 || [...limit, ...state].some(value => !Number.isFinite(value))) continue;
      const [maximum, , restrictionSeconds] = limit;
      const [used] = state;
      if (used >= maximum && restrictionSeconds > 0) waitMs = Math.max(waitMs, restrictionSeconds * 1000);
    }
  }
  return waitMs;
}
async function request(url: string, init: RequestInit = {}, session?: string): Promise<Response> {
  const run = async () => {
    const wait = Math.max(nextAllowedAt - Date.now(), 0);
    if (wait > 0) throw new Error("Trade indicó una pausa obligatoria de " + Math.ceil(wait / 1000) + " s. Esperá antes de volver a consultar.");
    const headers = new Headers(init.headers);
    headers.set("User-Agent", USER_AGENT);
    headers.set("Accept", "application/json, text/plain, */*");
    headers.set("Origin", ORIGIN);
    headers.set("X-Requested-With", "XMLHttpRequest");
    if (session) {
      const cookie = session.trim().replace(/^POESESSID=/i, "").replace(/^["']|["']$/g, "");
      if (cookie) headers.set("Cookie", "POESESSID=" + cookie);
    }
    const response = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(25000) });
    const rate = rateFrom(response.headers);
    if (response.status === 429) {
      const retry = rate.retryAfterSeconds ?? Math.max(5, Math.ceil(rateLimitWaitMs(response.headers) / 1000));
      nextAllowedAt = Math.max(nextAllowedAt, Date.now() + retry * 1000);
      throw new Error("Trade respondió HTTP 429 (límite de consultas). Marketforge pausó nuevas peticiones durante " + retry + " s. No se reintentó automáticamente.");
    }
    if (!response.ok) {
      const body = (await response.text()).slice(0, 350);
      throw new Error("Trade respondió HTTP " + response.status + (body ? ": " + body : ""));
    }
    const policyWait = rateLimitWaitMs(response.headers);
    if (policyWait > 0) nextAllowedAt = Math.max(nextAllowedAt, Date.now() + policyWait);
    return response;
  };
  const pending = requestQueue.then(run, run);
  requestQueue = pending.then(() => undefined, () => undefined);
  return pending;
}
async function json(url: string, session?: string): Promise<any> {
  const response = await request(url, {}, session);
  return response.json();
}
async function cached(game: TradeGame, key: string): Promise<any> {
  const cacheKey = game + ":" + key;
  const hit = dataCache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await json(ORIGIN + apiPath(game) + "/data/" + key);
  dataCache.set(cacheKey, { value, expires: Date.now() + 4 * 60 * 60 * 1000 });
  return value;
}
export async function getTradeCatalog(game: TradeGame) {
  const [leagues, stats, items] = await Promise.all([
    cached(game, "leagues"), cached(game, "stats"), cached(game, "items")
  ]);
  const leagueRows = (leagues.result ?? []).map((entry: any) => ({ id: String(entry.id), text: String(entry.text ?? entry.id) }));
  const statRows = (stats.result ?? []).map((group: any) => ({
    id: String(group.id), label: String(group.label ?? group.id),
    entries: (group.entries ?? []).map((entry: any) => ({ id: String(entry.id), text: String(entry.text ?? "") }))
  }));
  const itemRows = (items.result ?? []).map((group: any) => ({
    label: String(group.label ?? ""), entries: (group.entries ?? []).map((entry: any) => ({ type: String(entry.type ?? ""), text: String(entry.text ?? "") }))
  }));
  return { game, leagues: leagueRows, stats: statRows, itemCategories: itemRows, fetchedAt: new Date().toISOString(), rate: lastRateState };
}

function categoryFor(slot: string): string | null {
  const map: Record<string, string> = {
    "Casco": "armour.helmet", "Armadura": "armour.chest", "Guantes": "armour.gloves", "Botas": "armour.boots",
    "Cinturón": "accessory.belt", "Amuleto": "accessory.amulet", "Anillo": "accessory.ring",
    "Carcaj": "armour.quiver", "Escudo / Focus": "armour.shield"
  };
  return map[slot] ?? null;
}
function templateOf(text: string): string {
  return text.replace(/[+-]?\d+(?:\.\d+)?/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
}
function numericValues(text: string): number[] { return (text.match(/[+-]?\d+(?:\.\d+)?/g) ?? []).map(Number); }
function resolveStat(mod: string, catalog: any[]): { id: string; value: number | null; label: string } | null {
  const target = templateOf(mod);
  const matches: { id: string; value: number | null; label: string; score: number }[] = [];
  for (const group of catalog) for (const entry of group.entries ?? []) {
    if (!entry.text) continue;
    const candidate = templateOf(entry.text);
    if (candidate === target) {
      const values = numericValues(mod);
      matches.push({ id: entry.id, value: values.length === 1 ? values[0] : null, label: entry.text, score: 100 });
    }
  }
  if (matches.length !== 1) return null;
  return matches[0];
}
function currencyId(currency: string): string | null {
  const key = currency.toLowerCase();
  if (key.includes("divine")) return "divine";
  if (key.includes("exalted")) return "exalted";
  if (key.includes("chaos")) return "chaos";
  if (key.includes("mirror")) return "mirror";
  return null;
}
function toListing(id: string, data: any): TradeListing {
  const listing = data.listing ?? {};
  const item = data.item ?? {};
  const price = listing.price;
  return {
    id, name: String(item.name ?? ""), baseType: String(item.typeLine ?? ""),
    rarity: String(item.frameType ?? "unknown"),
    price: price && Number.isFinite(Number(price.amount)) ? { amount: Number(price.amount), currency: String(price.currency ?? "") } : null,
    seller: String(listing.account?.lastCharacterName ?? listing.account?.name ?? "Vendedor"),
    account: String(listing.account?.name ?? ""),
    online: Boolean(listing.whisper_token || listing.account?.online),
    itemLevel: Number.isFinite(Number(item.ilvl)) ? Number(item.ilvl) : null,
    mods: [...(item.implicitMods ?? []), ...(item.explicitMods ?? []), ...(item.craftedMods ?? [])].map(String),
    whisper: typeof listing.whisper === "string" ? listing.whisper : null
  };
}

export async function searchTrade(args: {
  game: TradeGame; league: string; item: any; budget: { amount: number | null; currency: string }; mode: "strict" | "balanced" | "budget"; phase: number;
}, session?: string): Promise<TradeSearchResult> {
  if (!args.league.trim()) throw new Error("Elegí una liga antes de buscar.");
  if (!args.item?.raw || !args.item?.baseType) throw new Error("El objeto equipado no contiene texto/base válida.");
  const stats = await cached(args.game, "stats");
  const statCatalog = (stats.result ?? []).map((group: any) => ({ id: String(group.id), entries: group.entries ?? [] }));
  const mods = [...(args.item.explicitMods ?? []), ...(args.item.implicitMods ?? [])];
  const filters: any[] = [];
  const appliedFilters: TradeSearchResult["appliedFilters"] = [];
  const skippedMods: string[] = [];
  for (const mod of mods) {
    const resolved = resolveStat(mod, statCatalog);
    if (!resolved) { skippedMods.push(mod); continue; }
    const filter: any = { id: resolved.id };
    if (resolved.value !== null) {
      const tolerance = args.mode === "strict" ? 1 : args.mode === "budget" ? (args.phase === 0 ? 0.7 : 0.55) : (args.phase === 0 ? 0.85 : 0.7);
      filter.value = { min: Math.max(0, Math.floor(resolved.value * tolerance)) };
    }
    filters.push(filter);
    appliedFilters.push({ label: resolved.label, id: resolved.id, value: resolved.value, source: mod });
  }
  const category = categoryFor(args.item.slot);
  const query: any = {
    status: { option: "online" },
    type: args.item.baseType,
    stats: [{ type: "and", filters }]
  };
  const filterGroups: any = { trade_filters: { filters: {} }, type_filters: { filters: {} } };
  if (category) filterGroups.type_filters.filters.category = { option: category };
  if (args.budget.amount !== null && Number.isFinite(args.budget.amount) && args.budget.amount >= 0) {
    const currency = currencyId(args.budget.currency);
    filterGroups.trade_filters.filters.price = { max: args.budget.amount, ...(currency ? { option: currency } : {}) };
  }
  if (Object.keys(filterGroups.trade_filters.filters).length || Object.keys(filterGroups.type_filters.filters).length) query.filters = filterGroups;
  const searchPath = args.game === "poe2" ? "/search/poe2/" : "/search/";
  if (args.game === "poe2" && args.item.rarity === "Unique" && args.item.name) query.name = args.item.name;
  if (args.game === "poe2") delete query.filters?.type_filters;
  const endpoint = ORIGIN + apiPath(args.game) + searchPath + encodeURIComponent(args.league);
  const response = await request(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, sort: { price: "asc" } }) }, session);
  const search: any = await response.json();
  if (!search.id || !Array.isArray(search.result)) throw new Error("Trade devolvió una respuesta de búsqueda incompleta. No se mostrarán resultados inventados.");
  const ids: string[] = search.result.slice(0, 10);
  const listings: TradeListing[] = [];
  for (let offset = 0; offset < ids.length; offset += 10) {
    const batch = ids.slice(offset, offset + 10);
    const url = ORIGIN + apiPath(args.game) + "/fetch/" + batch.join(",") + "?query=" + encodeURIComponent(search.id);
    const payload = await json(url, session);
    for (let index = 0; index < (payload.result ?? []).length; index++) {
      const row = payload.result[index];
      if (row && row.id) listings.push(toListing(String(row.id), row));
    }
  }
  const realmPath = args.game === "poe2" ? "trade2/search/poe2/" : "trade/search/";
  const tradeUrl = ORIGIN + "/" + realmPath + encodeURIComponent(args.league) + "/" + encodeURIComponent(search.id);
  return {
    game: args.game, league: args.league, total: Number(search.total ?? ids.length),
    searchId: String(search.id), tradeUrl, listings, appliedFilters, skippedMods, rate: lastRateState
  };
}

export function getTradeRuntimeStatus() {
  return { rate: lastRateState, nextAllowedAt: nextAllowedAt || null, userAgent: USER_AGENT, appVersion: app.getVersion() };
}
