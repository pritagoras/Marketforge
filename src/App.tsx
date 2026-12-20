import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, BarChart3, Bell, Bot, ChevronDown, CircleDot, Crosshair, Gem, LayoutDashboard, Search, Settings2, ShieldCheck, Swords, Wallet } from "lucide-react";
import { parsePoeItem, type ParsedPoeItem } from "./lib/poeItemParser";
import { createTradePlan, type TradeSearchPlan } from "./core/tradeSearchPlan";
import { createCharacter, EQUIPMENT_SLOTS, type CharacterProfile, type EquipmentSlot, type Game } from "./core/character";

type Section = "overview" | "upgrades" | "hunter" | "analytics" | "advisor" | "settings";
const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Resumen", icon: LayoutDashboard },
  { id: "upgrades", label: "Upgrade Finder", icon: Swords },
  { id: "hunter", label: "Market Hunter", icon: Crosshair },
  { id: "analytics", label: "Price Analytics", icon: BarChart3 },
  { id: "advisor", label: "AI Advisor", icon: Bot }
];
const STORAGE_KEY = "marketforge.character.v1";

function App() {
  const [section, setSection] = useState<Section>("overview");
  const [connected, setConnected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState("");
  const [version, setVersion] = useState("0.2.0");
  const [clipboardText, setClipboardText] = useState("");
  const [parseError, setParseError] = useState("");
  const [character, setCharacter] = useState<CharacterProfile>(() => createCharacter());
  const [activePlan, setActivePlan] = useState<TradeSearchPlan | null>(null);
  const [showProfile, setShowProfile] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CharacterProfile;
        if (parsed && parsed.equipment && parsed.game) setCharacter(parsed);
      }
    } catch { setNotice("No se pudo leer el personaje guardado. Se inició un perfil nuevo."); }
    setHydrated(true);
    if (window.marketforge) {
      void window.marketforge.secretStatus().then(setConnected);
      void window.marketforge.version().then(setVersion);
    }
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(character));
  }, [character, hydrated]);

  async function saveSession() {
    if (!window.marketforge) { setNotice("La gestión segura de credenciales está disponible en la versión de escritorio."); return; }
    try {
      await window.marketforge.saveSecret("poeSession", session);
      setSession("");
      setConnected(await window.marketforge.secretStatus());
      setNotice("Credencial guardada de forma cifrada en este equipo.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo guardar la credencial."); }
  }

  function importItem() {
    try {
      if (!clipboardText.trim()) throw new Error("Pegá primero un objeto.");
      const item = parsePoeItem(clipboardText);
      const slot = chooseSlot(item, character.equipment);
      if (!slot) throw new Error("No se pudo identificar una ranura compatible. El objeto no se importó.");
      if (character.equipment[slot] && !window.confirm("La ranura ya está ocupada. ¿Querés reemplazar el objeto actual?")) return;\n      setCharacter(current => ({ ...current, equipment: { ...current.equipment, [slot]: item } }));
      setClipboardText("");
      setParseError("");
      setNotice(item.name + " se asignó a " + EQUIPMENT_SLOTS.find(entry => entry.id === slot)?.label + ".");
    } catch (error) { setParseError(error instanceof Error ? error.message : "No se pudo interpretar el objeto."); }
  }

  function removeItem(slot: EquipmentSlot) {
    setCharacter(current => ({ ...current, equipment: { ...current.equipment, [slot]: null } }));
    if (activePlan?.slot === slot) setActivePlan(null);
  }

  const equippedCount = Object.values(character.equipment).filter(Boolean).length;
  const title = nav.find(item => item.id === section)?.label ?? "Configuración";
  const gameLabel = character.game === "poe2" ? "Path of Exile 2" : "Path of Exile 1";

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Gem size={20}/></div><div><strong>MARKETFORGE</strong><span>PATH OF EXILE INTELLIGENCE</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.id} className={section === item.id ? "nav-item active" : "nav-item"} onClick={() => setSection(item.id)}><item.icon size={17}/>{item.label}{item.id === "hunter" && <span className="soon">BETA</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <button className={section === "settings" ? "nav-item active" : "nav-item"} onClick={() => setSection("settings")}><Settings2 size={17}/>Configuración</button>
        <div className="connection"><span className="dot muted"/><div><b>Market engine</b><small>Planificador local disponible</small></div></div>
        <small className="version">Versión {version} · Desktop</small>
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">MARKETFORGE <span>/</span> {title.toUpperCase()}</div><div className="top-actions"><button className="icon-button" aria-label="Notificaciones"><Bell size={17}/></button><div className="league"><CircleDot size={13}/> {gameLabel} <ChevronDown size={14}/></div></div></header>
      {section === "overview" && <div className="content">
        <div className="welcome"><div><div className="eyebrow"><span className="pulse"/> MARKET INTELLIGENCE WORKSPACE</div><h1>Encontrá tu próxima <em>mejora.</em></h1><p>Analizá tu equipamiento, explorá el mercado y detectá oportunidades sin tener el juego abierto.</p></div><div className="welcome-icon"><Gem size={54}/></div></div>
        <div className="stat-grid"><Stat icon={<Activity/>} label="Objetos equipados" value={String(equippedCount)} detail="Guardados en este dispositivo"/><Stat icon={<Crosshair/>} label="Planes de búsqueda" value={activePlan ? "1" : "0"} detail="Criterios locales preparados"/><Stat icon={<Wallet/>} label="Presupuesto" value={character.budget ? character.budget + " " + character.currency : "Sin definir"} detail="Configurá tu personaje"/><Stat icon={<ShieldCheck/>} label="Conexión Trade" value={connected.includes("poeSession") ? "Credencial guardada" : "Sin configurar"} detail="Almacenamiento local cifrado"/></div>
        <div className="section-heading"><div><span className="eyebrow">MÓDULOS</span><h2>Tu centro de operaciones</h2></div><span className="muted-text">Seleccioná un módulo para comenzar</span></div>
        <div className="module-grid">
          <Module icon={<Swords/>} title="Upgrade Finder" desc="Pegá tu equipamiento y encontrá mejoras reales para tu build." onClick={() => setSection("upgrades")} tag="CORE"/>
          <Module icon={<Crosshair/>} title="Market Hunter" desc="Monitoreo continuo de ofertas, gangas y objetos casi perfectos." onClick={() => setSection("hunter")} tag="CORE"/>
          <Module icon={<BarChart3/>} title="Price Analytics" desc="Compará rolls, precios y valor relativo de cada publicación." onClick={() => setSection("analytics")} tag="MARKET"/>
          <Module icon={<Bot/>} title="AI Advisor" desc="Elegí proveedor y modelo para diseñar estrategias de búsqueda." onClick={() => setSection("advisor")} tag="AI"/>
        </div>
        <div className="notice"><ShieldCheck size={18}/><div><b>Privacidad primero</b><span>El personaje y el inventario se guardan localmente. Las credenciales se cifran en tu equipo y nunca se incluyen en el repositorio.</span></div></div>
      </div>}
      {section === "settings" && <div className="content narrow"><div className="page-title"><span className="eyebrow">PREFERENCIAS Y SEGURIDAD</span><h1>Configuración</h1><p>Las credenciales se almacenan localmente mediante cifrado del sistema operativo.</p></div><div className="panel"><h3>Path of Exile Trade</h3><label>POESESSID <span>Se guarda cifrada en este dispositivo</span></label><input type="password" value={session} onChange={e => setSession(e.target.value)} placeholder="Pegá tu POESESSID localmente"/><button className="primary" onClick={() => void saveSession()}>Guardar credencial</button><p className="helper">No pegues esta cookie en chats, issues ni archivos del proyecto. Si sospechás que se expuso, cerrá las sesiones de Path of Exile.</p><div className="saved">{connected.includes("poeSession") ? "● POESESSID guardada localmente" : "○ No hay POESESSID guardada"}</div></div>{notice && <div className="notice">{notice}</div>}<div className="panel"><h3>Proveedores de IA</h3><p className="muted-text">OpenAI, Gemini y Anthropic se configurarán en una próxima etapa. Sus claves también se guardarán cifradas localmente, nunca en archivos del repositorio.</p></div></div>}
      {section === "upgrades" && <div className="content">
        <div className="page-title"><span className="eyebrow">BUILD WORKSPACE</span><h1>Upgrade Finder</h1><p>Definí tu personaje y pegá objetos copiados del juego. El inventario se conserva al cerrar Marketforge.</p></div>
        <div className="panel profile-panel">
          <div className="panel-title-row"><div><h3>Perfil del personaje</h3><p className="muted-text">Estos datos contextualizan las búsquedas. Se guardan localmente.</p></div><button className="text-button" onClick={() => setShowProfile(value => !value)}>{showProfile ? "Ocultar" : "Editar perfil"}</button></div>
          {showProfile && <div className="profile-grid">
            <label>Juego<select value={character.game} onChange={e => setCharacter(current => ({...current,game:e.target.value as Game}))}><option value="poe2">Path of Exile 2</option><option value="poe1">Path of Exile 1</option></select></label>
            <label>Liga<input value={character.league} onChange={e => setCharacter(current => ({...current,league:e.target.value}))} placeholder="Ej. Fate of the Vaal"/></label>
            <label>Personaje<input value={character.name} onChange={e => setCharacter(current => ({...current,name:e.target.value}))} placeholder="Nombre del personaje"/></label>
            <label>Build / arquetipo<input value={character.build} onChange={e => setCharacter(current => ({...current,build:e.target.value}))} placeholder="Ej. Witch Contagion Leech"/></label>
            <label>Presupuesto<input type="number" min="0" value={character.budget} onChange={e => setCharacter(current => ({...current,budget:e.target.value}))} placeholder="Sin límite"/></label>
            <label>Moneda<select value={character.currency} onChange={e => setCharacter(current => ({...current,currency:e.target.value}))}><option>Divine Orb</option><option>Exalted Orb</option><option>Chaos Orb</option><option>Mirror of Kalandra</option></select></label>
          </div>}
        </div>
        <div className="panel import-panel"><h3>Importar objeto desde el juego</h3><p className="muted-text">Seleccioná el objeto en PoE, usá Ctrl+C y pegalo acá con Ctrl+V.</p><textarea className="item-input" value={clipboardText} onChange={event => setClipboardText(event.target.value)} onKeyDown={event => {if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {event.preventDefault();importItem();}}} placeholder={"Rarity: Rare\nDoom Shelter\nExpert Hexer's Robe\n--------\nItem Level: 82\n--------\n+ to maximum Life"} rows={8}/><div className="import-actions"><span className="helper">Ctrl + Enter para importar</span><button className="primary" onClick={importItem}>Importar y asignar ranura</button></div>{parseError && <p className="error-text">{parseError}</p>}</div>
        <div className="section-heading"><div><span className="eyebrow">CHARACTER GEAR</span><h2>Equipamiento</h2></div><span className="muted-text">{equippedCount} / {EQUIPMENT_SLOTS.length} ranuras</span></div>
        <div className="equipment-grid">{EQUIPMENT_SLOTS.map(slot => {const item=character.equipment[slot.id];return <article className={item ? "equipment-slot filled" : "equipment-slot"} key={slot.id}><div className="slot-top"><span>{slot.label}</span><span className="slot-state">{item ? "EQUIPADO" : "VACÍO"}</span></div>{item ? <><strong>{item.name}</strong><small>{item.baseType} · {item.rarity}{item.itemLevel !== null ? " · iLvl " + item.itemLevel : ""}</small><ul>{[...item.explicitMods,...item.implicitMods].slice(0,6).map((mod,index)=><li key={index}>{mod}</li>)}</ul><div className="slot-actions"><button className="text-button" onClick={() => setActivePlan(createTradePlan(character,slot.id,item))}>Preparar búsqueda</button><button className="remove-item" onClick={() => removeItem(slot.id)}>Quitar</button></div></> : <p>Importá un objeto compatible para esta ranura.</p>}</article>;})}</div>
        {activePlan && <div className="panel plan-panel"><div className="panel-title-row"><div><span className="eyebrow">TRADE SEARCH BLUEPRINT</span><h3>Plan de búsqueda: {EQUIPMENT_SLOTS.find(slot=>slot.id===activePlan.slot)?.label}</h3></div><button className="text-button" onClick={()=>setActivePlan(null)}>Cerrar</button></div><p className="muted-text">Criterios iniciales derivados del objeto actual. Todavía no se envía ninguna consulta al Trade ni se usa POESESSID.</p><div className="plan-meta"><span>{activePlan.game.toUpperCase()}</span><span>{activePlan.league || "Liga sin definir"}</span><span>{activePlan.targetBase}</span></div><div className="plan-stats">{activePlan.desiredStats.map((stat,index)=><div key={index}><b>{stat.sourceText}</b><small>{stat.numericValues.length ? "Roll actual: " + stat.numericValues.join("–") + " · buscar igual o mejor" : "Modificador a conservar como criterio"}</small></div>)}</div><div className="import-actions"><span className="helper">Formato interno listo para conectar al adaptador oficial de Trade.</span><button className="primary" onClick={()=>void navigator.clipboard.writeText(JSON.stringify(activePlan,null,2)).then(()=>setNotice("Plan de búsqueda copiado como JSON."),()=>setNotice("No se pudo copiar el plan."))}>Copiar plan JSON</button></div></div>}
      </div>}
      {section !== "overview" && section !== "settings" && section !== "upgrades" && <div className="content"><div className="page-title"><span className="eyebrow">MARKETFORGE MODULE</span><h1>{title}</h1><p>{section === "hunter" ? "Monitoreo de mercado con límites de consulta y pausas adaptativas." : section === "analytics" ? "Comparación determinista de rolls, precios y valor relativo." : "La IA diseña estrategias; el motor local ejecuta y puntúa las búsquedas."}</p></div><div className="empty-state"><div className="empty-icon"><Search size={27}/></div><h2>Módulo en preparación</h2><p>El perfil del personaje, el inventario persistente y el generador de criterios ya están preparados. La conexión Trade y el motor de comparación todavía no están implementados.</p><button className="secondary" onClick={() => setSection("upgrades")}>Ir a Upgrade Finder <ArrowUpRight size={15}/></button></div></div>}
    </main>
    {notice && section !== "settings" && <div className="toast">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
  </div>;
}

function chooseSlot(item: ParsedPoeItem, equipment: CharacterProfile["equipment"]): EquipmentSlot | null {
  const candidates: EquipmentSlot[] = item.slot === "Anillo" ? ["ring1","ring2"]
    : item.slot === "Arma" ? ["weapon1","weapon2"]
    : item.slot === "Casco" ? ["helmet"]
    : item.slot === "Armadura" ? ["body"]
    : item.slot === "Guantes" ? ["gloves"]
    : item.slot === "Botas" ? ["boots"]
    : item.slot === "Cinturón" ? ["belt"]
    : item.slot === "Amuleto" ? ["amulet"]
    : item.slot === "Carcaj" ? ["quiver"]
    : item.slot === "Escudo / Focus" ? ["offhand"] : [];
  return candidates.find(slot => !equipment[slot]) ?? candidates[0] ?? null;
}

function Stat({icon,label,value,detail}:{icon:React.ReactNode;label:string;value:string;detail:string}) { return <div className="stat-card"><div className="stat-top">{icon}<span>{label}</span></div><strong>{value}</strong><small>{detail}</small></div>; }
function Module({icon,title,desc,onClick,tag}:{icon:React.ReactNode;title:string;desc:string;onClick:()=>void;tag:string}) { return <button className="module-card" onClick={onClick}><div className="module-top"><span className="module-icon">{icon}</span><span className="tag">{tag}</span></div><h3>{title}</h3><p>{desc}</p><span className="module-link">Abrir módulo <ArrowUpRight size={14}/></span></button>; }
export default App;
