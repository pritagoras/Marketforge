import type { ParsedPoeItem } from "../lib/poeItemParser";
import type { CharacterProfile, EquipmentSlot } from "./character";

export type PlannedStat = { sourceText: string; numericValues: number[] };
export type TradeSearchPlan = {
  schemaVersion: 1;
  status: "prepared-not-submitted";
  game: CharacterProfile["game"];
  league: string;
  character: string;
  build: string;
  slot: EquipmentSlot;
  targetBase: string;
  currentItem: string;
  budget: { amount: number | null; currency: string };
  desiredStats: PlannedStat[];
  notes: string[];
};

function extractNumbers(line: string): number[] {
  return (line.match(/[+-]?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

export function createTradePlan(character: CharacterProfile, slot: EquipmentSlot, item: ParsedPoeItem): TradeSearchPlan {
  const desiredStats = [...item.explicitMods, ...item.implicitMods].map(sourceText => ({
    sourceText,
    numericValues: extractNumbers(sourceText)
  }));
  const amount = character.budget.trim() ? Number(character.budget) : null;
  return {
    schemaVersion: 1,
    status: "prepared-not-submitted",
    game: character.game,
    league: character.league.trim(),
    character: character.name.trim(),
    build: character.build.trim(),
    slot,
    targetBase: item.baseType,
    currentItem: item.name,
    budget: { amount: amount !== null && Number.isFinite(amount) ? amount : null, currency: character.currency },
    desiredStats,
    notes: [
      "Criterios preliminares derivados del objeto equipado; requieren normalización a IDs oficiales de mods de Trade.",
      "Los valores numéricos son rolls observados, no una simulación de mejora de DPS o defensas.",
      "Este plan no genera una URL de búsqueda ni realiza peticiones de red."
    ]
  };
}
