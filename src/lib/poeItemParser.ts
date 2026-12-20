export type ParsedPoeItem = {
  raw: string;
  rarity: string;
  name: string;
  baseType: string;
  itemLevel: number | null;
  quality: number | null;
  explicitMods: string[];
  implicitMods: string[];
  requirements: string[];
  slot: string;
};

const separator = "--------";

function classifySlot(base: string): string {
  const value = base.toLowerCase();
  if (/helmet|helm|hood|mask|crown|circlet|cap|hat/.test(value)) return "Casco";
  if (/body armour|robe|vestment|tunic|coat|garb|plate|regalia/.test(value)) return "Armadura";
  if (/gloves|gauntlets|mitts|wraps/.test(value)) return "Guantes";
  if (/boots|greaves|slippers|shoes/.test(value)) return "Botas";
  if (/belt|sash|girdle/.test(value)) return "Cinturón";
  if (/ring/.test(value)) return "Anillo";
  if (/amulet|talisman/.test(value)) return "Amuleto";
  if (/quiver/.test(value)) return "Carcaj";
  if (/shield|buckler|focus/.test(value)) return "Escudo / Focus";
  if (/staff|wand|sceptre|scepter|bow|crossbow|spear|quarterstaff|mace|sword|axe|dagger/.test(value)) return "Arma";
  return "Sin clasificar";
}

export function parsePoeItem(raw: string): ParsedPoeItem {
  const lines = raw.split(/\\r?\\n/).map(line => line.trim()).filter(Boolean);
  const rarityLine = lines.find(line => line.startsWith("Rarity:")) ?? "Rarity: Normal";
  const rarity = rarityLine.replace("Rarity:", "").trim();
  const rarityIndex = lines.indexOf(rarityLine);
  const name = lines[rarityIndex + 1] ?? "Objeto sin nombre";
  const baseType = lines[rarityIndex + 2] ?? name;
  const itemLevelMatch = raw.match(/Item Level:\\s*(\\d+)/i);
  const qualityMatch = raw.match(/Quality:\\s*\\+(\\d+)%/i);
  const requirements = lines.filter(line => /^(Requires|Requires Level|Requires Str|Requires Dex|Requires Int)/i.test(line));
  const sections = raw.split(/^-{8}$/m).map(section => section.split(/\\r?\\n/).map(line => line.trim()).filter(Boolean));
  const itemLevelSection = sections.findIndex(section => section.some(line => /^Item Level:/i.test(line)));
  const modSections = itemLevelSection >= 0 ? sections.slice(itemLevelSection + 1) : sections.slice(1);
  const cleanMods = (section: string[]) => section.filter(line =>
    !/^(Item Level:|Quality:|Sockets:|Armour:|Evasion Rating:|Energy Shield:|Physical Damage:|Elemental Damage:|Critical Strike Chance:|Attacks per Second:|Weapon Range:|Requirements:|Requires)/i.test(line) &&
    !/^(Unidentified|Corrupted|Mirrored|Fractured Item|Synthesised Item|Unmodifiable|Influenced)/i.test(line) &&
    !/^This is a Support Gem|^Right click to|^Place into an item socket/i.test(line)
  );
  const nonEmptyModSections = modSections.map(cleanMods).filter(section => section.length > 0);
  const explicitMods = nonEmptyModSections[0] ?? [];
  const implicitMods = nonEmptyModSections.slice(1).flat();

  return {
    raw,
    rarity,
    name,
    baseType,
    itemLevel: itemLevelMatch ? Number(itemLevelMatch[1]) : null,
    quality: qualityMatch ? Number(qualityMatch[1]) : null,
    explicitMods,
    implicitMods,
    requirements,
    slot: classifySlot(baseType)
  };
}
