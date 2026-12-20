import { useEffect, useState } from "react";\nimport { parsePoeItem, type ParsedPoeItem } from "./lib/poeItemParser";
import { Activity, ArrowUpRight, BarChart3, Bell, Bot, ChevronDown, CircleDot, Crosshair, Gem, LayoutDashboard, Search, Settings2, ShieldCheck, Swords, Wallet } from "lucide-react";

type Section = "overview" | "upgrades" | "hunter" | "analytics" | "advisor" | "settings";
const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Resumen", icon: LayoutDashboard },
  { id: "upgrades", label: "Upgrade Finder", icon: Swords },
  { id: "hunter", label: "Market Hunter", icon: Crosshair },
  { id: "analytics", label: "Price Analytics", icon: BarChart3 },
  { id: "advisor", label: "AI Advisor", icon: Bot }
];

function App() {
  const [section, setSection] = useState<Section>("overview");
  const [connected, setConnected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState("");
  const [version, setVersion] = useState("0.1.0");\n  const [clipboardText, setClipboardText] = useState("");\n  const [items, setItems] = useState<ParsedPoeItem[]>([]);\n  const [parseError, setParseError] = useState("");

  useEffect(() => {
    if (window.marketforge) {
      void window.marketforge.secretStatus().then(setConnected);
      void window.marketforge.version().then(setVersion);
    }
  }, []);

  async function saveSession() {
    if (!window.marketforge) { setNotice("La gestión segura de credenciales está disponible en la versión de escritorio."); return; }
    try {
      await window.marketforge.saveSecret("poeSession", session);
      setSession("");
      setConnected(await window.marketforge.secretStatus());
      setNotice("Credencial guardada de forma cifrada en este equipo.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo guardar la credencial."); }
  }

  const title = nav.find(item => item.id === section)?.label ?? "Configuración";
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Gem size={20}/></div><div><strong>MARKETFORGE</strong><span>PATH OF EXILE INTELLIGENCE</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.id} className={section === item.id ? "nav-item active" : "nav-item"} onClick={() => setSection(item.id)}><item.icon size={17}/>{item.label}{item.id === "hunter" && <span className="soon">BETA</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <button className={section === "settings" ? "nav-item active" : "nav-item"} onClick={() => setSection("settings")}><Settings2 size={17}/>Configuración</button>
        <div className="connection"><span className="dot muted"/><div><b>Market engine</b><small>Esperando configuración</small></div></div>
        <small className="version">Versión {version} · Desktop</small>
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">MARKETFORGE <span>/</span> {title.toUpperCase()}</div><div className="top-actions"><button className="icon-button" aria-label="Notificaciones"><Bell size={17}/></button><div className="league"><CircleDot size={13}/> Path of Exile 2 <ChevronDown size={14}/></div></div></header>
      {section === "overview" && <div className="content">
        <div className="welcome"><div><div className="eyebrow"><span className="pulse"/> MARKET INTELLIGENCE WORKSPACE</div><h1>Encontrá tu próxima <em>mejora.</em></h1><p>Analizá tu equipamiento, explorá el mercado y detectá oportunidades sin tener el juego abierto.</p></div><div className="welcome-icon"><Gem size={54}/></div></div>
        <div className="stat-grid"><Stat icon={<Activity/>} label="Búsquedas activas" value="—" detail="Motor aún no conectado"/><Stat icon={<Crosshair/>} label="Oportunidades" value="—" detail="Esperando datos de mercado"/><Stat icon={<Wallet/>} label="Presupuesto" value="Sin definir" detail="Configurá tu personaje"/><Stat icon={<ShieldCheck/>} label="Conexión Trade" value={connected.includes("poeSession") ? "Credencial guardada" : "Sin configurar"} detail="Almacenamiento local cifrado"/></div>
        <div className="section-heading"><div><span className="eyebrow">MÓDULOS</span><h2>Tu centro de operaciones</h2></div><span className="muted-text">Seleccioná un módulo para comenzar</span></div>
        <div className="module-grid">
          <Module icon={<Swords/>} title="Upgrade Finder" desc="Pegá tu equipamiento y encontrá mejoras reales para tu build." onClick={() => setSection("upgrades")} tag="CORE"/>
          <Module icon={<Crosshair/>} title="Market Hunter" desc="Monitoreo continuo de ofertas, gangas y objetos casi perfectos." onClick={() => setSection("hunter")} tag="CORE"/>
          <Module icon={<BarChart3/>} title="Price Analytics" desc="Compará rolls, precios y valor relativo de cada publicación." onClick={() => setSection("analytics")} tag="MARKET"/>
          <Module icon={<Bot/>} title="AI Advisor" desc="Elegí proveedor y modelo para diseñar estrategias de búsqueda." onClick={() => setSection("advisor")} tag="AI"/>
        </div>
        <div className="notice"><ShieldCheck size={18}/><div><b>Privacidad primero</b><span>Las credenciales se guardan cifradas en tu equipo. Nunca se incluyen en el repositorio ni se envían al modelo de IA.</span></div></div>
      </div>}
      {section === "settings" && <div className="content narrow"><div className="page-title"><span className="eyebrow">PREFERENCIAS Y SEGURIDAD</span><h1>Configuración</h1><p>Las credenciales se almacenan localmente mediante cifrado del sistema operativo.</p></div><div className="panel"><h3>Path of Exile Trade</h3><label>POESESSID <span>Se guarda cifrada en este dispositivo</span></label><input type="password" value={session} onChange={e => setSession(e.target.value)} placeholder="Pegá tu POESESSID localmente"/><button className="primary" onClick={() => void saveSession()}>Guardar credencial</button><p className="helper">No pegues esta cookie en chats, issues ni archivos del proyecto. Si sospechás que se expuso, cerrá las sesiones de Path of Exile.</p><div className="saved">{connected.includes("poeSession") ? "● POESESSID guardada localmente" : "○ No hay POESESSID guardada"}</div></div>{notice && <div className="notice">{notice}</div>}<div className="panel"><h3>Proveedores de IA</h3><p className="muted-text">OpenAI, Gemini y Anthropic se configurarán en una próxima etapa. Sus claves también se guardarán cifradas localmente, nunca en archivos del repositorio.</p></div></div>}
      {section === "upgrades" && <div className="content"><div className="page-title"><span className="eyebrow">BUILD WORKSPACE</span><h1>Upgrade Finder</h1><p>Pegá un objeto copiado del juego. Marketforge extrae sus propiedades y lo incorpora al inventario de tu personaje.</p></div><div className="panel import-panel"><h3>Importar objeto desde el juego</h3><p className="muted-text">En PoE, seleccioná el objeto y usá Ctrl+C. Después pegalo acá con Ctrl+V.</p><textarea className="item-input" value={clipboardText} onChange={event => setClipboardText(event.target.value)} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); try { const item = parsePoeItem(clipboardText); if (!clipboardText.trim()) throw new Error("Pegá primero un objeto."); setItems(current => [...current, item]); setClipboardText(""); setParseError(""); } catch (error) { setParseError(error instanceof Error ? error.message : "No se pudo interpretar el objeto."); } } }} placeholder={"Rarity: Rare\\nDoom Shelter\\nExpert ...\\n--------\\n+..."} rows={9}/><div className="import-actions"><span className="helper">Ctrl + Enter para importar</span><button className="primary" onClick={() => { try { if (!clipboardText.trim()) throw new Error("Pegá primero un objeto."); const item = parsePoeItem(clipboardText); setItems(current => [...current, item]); setClipboardText(""); setParseError(""); } catch (error) { setParseError(error instanceof Error ? error.message : "No se pudo interpretar el objeto."); } }}>Importar objeto</button></div>{parseError && <p className="error-text">{parseError}</p>}</div><div className="section-heading"><div><span className="eyebrow">CHARACTER GEAR</span><h2>Equipamiento importado</h2></div><span className="muted-text">{items.length} objetos</span></div>{items.length === 0 ? <div className="empty-state compact"><div className="empty-icon"><Search size={27}/></div><h2>Tu inventario está vacío</h2><p>Los objetos que importes aparecerán acá. Todavía no se realizan búsquedas de Trade ni se calculan mejoras.</p></div> : <div className="gear-list">{items.map((item,index) => <article className="gear-card" key={index}><div className="gear-heading"><span className="tag">{item.slot}</span><button className="remove-item" onClick={() => setItems(current => current.filter((_,i) => i !== index))}>Quitar</button></div><strong>{item.name}</strong><span className="gear-base">{item.baseType} · {item.rarity}{item.itemLevel !== null ? ` · iLvl ${item.itemLevel}` : ""}</span>{item.quality !== null && <small>Calidad: +{item.quality}%</small>}<ul>{[...item.implicitMods,...item.explicitMods].map((mod,i) => <li key={i}>{mod}</li>)}</ul></article>)}</div>}</div>}
      {section !== "overview" && section !== "settings" && section !== "upgrades" && <div className="content"><div className="page-title"><span className="eyebrow">MARKETFORGE MODULE</span><h1>{title}</h1><p>{section === "hunter" ? "Creá búsquedas persistentes y encontrá oportunidades mientras hacés otras cosas." : section === "analytics" ? "Entendé cuánto vale realmente cada combinación de modificadores." : "La IA diseña estrategias; el motor local ejecuta y puntúa las búsquedas."}</p></div><div className="empty-state"><div className="empty-icon"><Search size={27}/></div><h2>Módulo en preparación</h2><p>El parser de objetos y la importación de equipamiento son el primer bloque funcional. El motor de Trade llegará después, con control adaptativo de rate limits.</p><button className="secondary" onClick={() => setSection("settings")}>Configurar conexiones <ArrowUpRight size={15}/></button></div></div>}
    </main>
    {notice && section !== "settings" && <div className="toast">{notice}</div>}
  </div>;
}
function Stat({icon,label,value,detail}:{icon:React.ReactNode;label:string;value:string;detail:string}) { return <div className="stat-card"><div className="stat-top">{icon}<span>{label}</span></div><strong>{value}</strong><small>{detail}</small></div>; }
function Module({icon,title,desc,onClick,tag}:{icon:React.ReactNode;title:string;desc:string;onClick:()=>void;tag:string}) { return <button className="module-card" onClick={onClick}><div className="module-top"><span className="module-icon">{icon}</span><span className="tag">{tag}</span></div><h3>{title}</h3><p>{desc}</p><span className="module-link">Abrir módulo <ArrowUpRight size={14}/></span></button>; }
export default App;