import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("marketforge", {
  saveSecret: (key: string, value: string) => ipcRenderer.invoke("secrets:save", key, value) as Promise<boolean>,
  secretStatus: () => ipcRenderer.invoke("secrets:status") as Promise<string[]>,
  version: () => ipcRenderer.invoke("app:version") as Promise<string>
});