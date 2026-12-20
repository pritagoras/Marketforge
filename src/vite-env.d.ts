/// <reference types="vite/client" />
interface Window {
  marketforge?: {
    saveSecret(key: string, value: string): Promise<boolean>;
    secretStatus(): Promise<string[]>;
    version(): Promise<string>;
  };
}