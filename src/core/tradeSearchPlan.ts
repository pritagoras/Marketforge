import type { ParsedPoeItem } from "../lib/poeItemParser";
import type { CharacterProfile, EquipmentSlot } from "./character";

export type SearchMode = "strict" | "balanced" | "budget";
export type FilterKind = "required" | "preferred" | "optional";
export type SearchFilter = {
  id: string;
  label: string;
  kind: FilterKind;
  value: string;
  explanation: string;
  source: string;
};
export type SearchPhase = {
  id: string;
  title: string;
  description: string;
  tolerance: number;
  filters: SearchFilter[];
};
export type TradeSearchPlan = {
  schemaVersion: 2;
  status: "preview-only";
  game: CharacterProfile["game"];
  league: string;
  character: string;
  build: string;
  slot: EquipmentSlot;
  targetBase: string;
  currentItem: string;
  budget: { amount: number | null; currency: string };
  mode: SearchMode;
  phases: SearchPhase[];
  warnings: string[];
};

type StatRule = { key: string; label: string; pattern: RegExp; direction: "higher" | "lower"; note: string };
const STAT_RULES: StatRule[] = [
  { key: "life", label: "Vida máxima", pattern: /maximum Life|to Life|to maximum Life/i, direction: "higher", note: "Supervivencia: se prioriza mantener o superar la vida actual." },
  { key: "mana", label: "Maná máximo", pattern: /maximum Mana|to Mana/i, direction: "higher", note: "Reserva de maná disponible." },
  { key: "fire-res", label: "Resistencia al fuego", pattern: /Fire Resistance/i, direction: "higher", note: "Resistencia elemental." },
  { key: "cold-res", label: "Resistencia al frío", pattern: /Cold Resistance/i, direction: "higher", note: "Resistencia elemental." },
  { key: "lightning-res", label: "Resistencia al rayo", pattern: /Lightning Resistance/i, direction: "higher", note: "Resistencia elemental." },
  { key: "chaos-res", label: "Resistencia al caos", pattern: /Chaos Resistance/i, direction: "higher", note: "Resistencia al caos." },
  { key: "all-res", label: "Todas las resistencias", pattern: /to all Elemental Resistances|to all Resistances/i, direction: "higher", note: "Aporta varias resistencias con un solo modificador." },
  { key: "movement", label: "Velocidad de movimiento", pattern: /Movement Speed/i, direction: "higher", note: "Movilidad; especialmente relevante en botas." },
  { key: "cast-speed", label: "Velocidad de lanzamiento", pattern: /Cast Speed/i, direction: "higher", note: "Velocidad de lanzamiento de hechizos." },
  { key: "attack-speed", label: "Velocidad de ataque", pattern: /Attack Speed/i, direction: "higher", note: "Solo aporta valor si la build escala con ataques." },
  { key: "spell-damage", label: "Daño de hechizos", pattern: /Spell Damage/i, direction: "higher", note: "Daño de hechizos; su valor depende de la build." },
  { key: "chaos-damage", label: "Daño de caos", pattern: /Chaos Damage|Damage over Time Multiplier/i, direction: "higher", note: "Daño de caos o daño degenerativo." },
  { key: "armour", label: "Armadura", pattern: /Armour/i, direction: "higher", note: "Defensa física." },
  { key: "evasion", label: "Evasión", pattern: /Evasion/i, direction: "higher", note: "Defensa por evasión." },
  { key: "energy-shield", label: "Escudo de energía", pattern: /Energy Shield/i, direction: "higher", note: "Defensa por escudo de energía." },
  { key: "strength", label: "Fuerza", pattern: /Strength/i, direction: "higher", note: "Atributo y requisito de equipamiento." },
  { key: "dexterity", label: "Destreza", pattern: /Dexterity/i, direction: "higher", note: "Atributo y requisito de equipamiento." },
  { key: "intelligence", label: "Inteligencia", pattern: /Intelligence/i, direction: "higher", note: "Atributo y requisito de equipamiento." }
];

function numbers(line: string): number[] {
  return (line.match(/[+-]?\d+(?:\.\d+)?/g) ?? []).map(Number);
}
function getRule(line: string): StatRule | undefined {
  return STAT_RULES.find(rule => rule.pattern.test(line));
}
function threshold(values: number[], mode: SearchMode, tolerance: number): string {
  if (!values.length) return "Conservar el modificador; sin umbral numérico fiable";
  if (values.length > 1) return "Comparar rango completo; sin umbral automático";
  const value = values[0];
  if (mode === "strict") return "mínimo " + value;
  return "mínimo " + Math.max(1, Math.floor(value * tolerance));
}
function kindFor(line: string, mode: SearchMode): FilterKind {
  if (/maximum Life|Resistance|Movement Speed/i.test(line)) return "required";
  return mode === "strict" ? "preferred" : "required";
}

function buildPhase(item: ParsedPoeItem, character: CharacterProfile, mode: SearchMode, tolerance: number, id: string, title: string, description: string): SearchPhase {
  const filters: SearchFilter[] = [];
  filters.push({ id: "online", label: "Estado del vendedor", kind: "required", value: "Online", explanation: "Evita publicaciones sin vendedor disponible.", source: "Trade status" });
  filters.push({ id: "slot", label: "Categoría de objeto", kind: "required", value: item.slot + " · " + item.baseType, explanation: "Limita la búsqueda a la ranura que se está reemplazando.", source: "Objeto equipado" });
  if (character.budget.trim() && Number(character.budget) >= 0) {
    filters.push({ id: "budget", label: "Precio máximo", kind: "required", value: character.budget + " " + character.currency, explanation: "No mostrar ofertas por encima del presupuesto indicado.", source: "Perfil" });
  }
  const mods = [...item.explicitMods, ...item.implicitMods];
  const seen = new Set<string>();
  for (const line of mods) {
    const rule = getRule(line);
    if (!rule) {
      filters.push({ id: "mod-" + filters.length, label: line, kind: "optional", value: "Buscar equivalencia textual", explanation: "Mod no reconocido por el catálogo local. No se convierte a un ID oficial automáticamente.", source: "Mod del objeto" });
      continue;
    }
    const key = rule.key;
    if (seen.has(key)) continue;
    seen.add(key);
    const values = numbers(line);
    filters.push({
      id: key,
      label: rule.label,
      kind: kindFor(line, mode),
      value: threshold(values, mode, tolerance),
      explanation: rule.note,
      source: line
    });
  }
  return { id, title, description, tolerance, filters };
}

export function createTradePlan(character: CharacterProfile, slot: EquipmentSlot, item: ParsedPoeItem, mode: SearchMode = "balanced"): TradeSearchPlan {
  const budget = character.budget.trim() ? Number(character.budget) : null;
  const validBudget = budget !== null && Number.isFinite(budget) && budget >= 0 ? budget : null;
  const phases = mode === "strict"
    ? [buildPhase(item, character, mode, 1, "exact", "Fase 1 · Mejora estricta", "Prioriza reemplazos que igualen o superen los rolls actuales.")]
    : mode === "budget"
      ? [
          buildPhase(item, character, mode, 0.7, "value", "Fase 1 · Mejor valor", "Relaja los mínimos para encontrar una mejora eficiente dentro del presupuesto."),
          buildPhase(item, character, mode, 0.55, "fallback", "Fase 2 · Ampliar alternativas", "Amplía la búsqueda si hay pocas publicaciones.")
        ]
      : [
          buildPhase(item, character, mode, 0.85, "balanced", "Fase 1 · Equilibrada", "Busca rolls cercanos a los actuales sin exigir una copia perfecta."),
          buildPhase(item, character, mode, 0.7, "fallback", "Fase 2 · Más alternativas", "Relaja los umbrales para aumentar el abanico de precios y combinaciones.")
        ];
  return {
    schemaVersion: 2,
    status: "preview-only",
    game: character.game,
    league: character.league.trim(),
    character: character.name.trim(),
    build: character.build.trim(),
    slot,
    targetBase: item.baseType,
    currentItem: item.name,
    budget: { amount: validBudget, currency: character.currency },
    mode,
    phases,
    warnings: [
      "Vista previa local: todavía no se envían consultas al sitio de Trade.",
      "Los nombres de mods se reconocen mediante reglas locales; los no reconocidos quedan como texto y no se inventan IDs oficiales.",
      "Los mínimos son umbrales heurísticos basados en los números visibles del objeto, no una simulación de DPS, defensas ni valor de mercado.",
      "La búsqueda real requerirá contrastar los IDs y filtros con los datos vigentes de Trade para el juego seleccionado."
    ]
  };
}
