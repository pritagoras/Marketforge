import { app, BrowserWindow, ipcMain, safeStorage, shell } from "electron";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { getTradeCatalog, searchTrade, getTradeRuntimeStatus, type TradeGame } from "./trade";

const isDev = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;
const secretFile = () => join(app.getPath("userData"), "secrets.enc");

async function readSecrets(): Promise<Record<string, string>> {
  try {
    const encrypted = await readFile(secretFile());
    if (!safeStorage.isEncryptionAvailable()) return {};
    return JSON.parse(safeStorage.decryptString(encrypted)) as Record<string, string>;
  } catch { return {}; }
}

async function writeSecrets(values: Record<string, string>): Promise<void> {
  if (!safeStorage.isEncryptionAvailable()) throw new Error("El cifrado seguro del sistema no está disponible.");
  const path = secretFile();
  await mkdir(app.getPath("userData"), { recursive: true });
  await writeFile(path, safeStorage.encryptString(JSON.stringify(values)), { mode: 0o600 });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1050, minHeight: 700,
    backgroundColor: "#101311",
    title: "Marketforge",
    webPreferences: {
      preload: join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  if (isDev) void mainWindow.loadURL("http://127.0.0.1:5173");
  else void mainWindow.loadFile(join(__dirname, "../dist/index.html"));
}

ipcMain.handle("secrets:save", async (_event, key: string, value: string) => {
  if (!["openai", "gemini", "anthropic", "poeSession"].includes(key)) throw new Error("Proveedor no válido.");
  const secrets = await readSecrets();
  if (value.trim()) secrets[key] = value.trim(); else delete secrets[key];
  await writeSecrets(secrets);
  return true;
});
ipcMain.handle("secrets:status", async () => {
  const secrets = await readSecrets();
  return Object.keys(secrets);
});
ipcMain.handle("trade:catalog", async (_event, game: TradeGame) => {
  if (game !== "poe1" && game !== "poe2") throw new Error("Juego no válido.");
  return getTradeCatalog(game);
});
ipcMain.handle("trade:search", async (_event, args: Parameters<typeof searchTrade>[0]) => {
  if (!args || (args.game !== "poe1" && args.game !== "poe2")) throw new Error("Parámetros de búsqueda no válidos.");
  const secrets = await readSecrets();
  return searchTrade(args, secrets.poeSession);
});
ipcMain.handle("trade:status", () => getTradeRuntimeStatus());
ipcMain.handle("app:openExternal", async (_event, url: string) => {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "www.pathofexile.com") throw new Error("Solo se permiten enlaces oficiales de Path of Exile.");
  await shell.openExternal(url);
  return true;
});
ipcMain.handle("app:version", () => app.getVersion());

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });