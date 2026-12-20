import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("marketforge", {
  saveSecret: (key: string, value: string) => ipcRenderer.invoke("secrets:save", key, value) as Promise<boolean>,
  secretStatus: () => ipcRenderer.invoke("secrets:status") as Promise<string[]>,
  version: () => ipcRenderer.invoke("app:version") as Promise<string>,
  tradeCatalog: (game: "poe1" | "poe2") => ipcRenderer.invoke("trade:catalog", game) as Promise<{
    game: "poe1" | "poe2";
    leagues: { id: string; text: string }[];
    stats: { id: string; label: string; entries: { id: string; text: string }[] }[];
    itemCategories: { label: string; entries: { type: string; text: string }[] }[];
    fetchedAt: string;
    rate: { policy: string | null; state: string | null; retryAfterSeconds: number | null; observedAt: string };
  }>,
  searchTrade: (args: {
    game: "poe1" | "poe2";
    league: string;
    item: unknown;
    budget: { amount: number | null; currency: string };
    mode: "strict" | "balanced" | "budget";
    phase: number;
  }) => ipcRenderer.invoke("trade:search", args) as Promise<{
    game: "poe1" | "poe2";
    league: string;
    total: number;
    searchId: string;
    tradeUrl: string;
    listings: {
      id: string; name: string; baseType: string; rarity: string;
      price: { amount: number; currency: string } | null;
      seller: string; account: string; online: boolean; itemLevel: number | null;
      mods: string[]; whisper: string | null;
    }[];
    appliedFilters: { label: string; id: string; value: number | null; source: string }[];
    skippedMods: string[];
    rate: { policy: string | null; state: string | null; retryAfterSeconds: number | null; observedAt: string };
  }>,
  tradeStatus: () => ipcRenderer.invoke("trade:status"),
  openExternal: (url: string) => ipcRenderer.invoke("app:openExternal", url) as Promise<boolean>
});
