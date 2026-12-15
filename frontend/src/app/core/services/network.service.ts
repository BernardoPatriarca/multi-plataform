import { Injectable, signal } from '@angular/core';
import { Network } from '@capacitor/network';

/** Estado da conexão (plugin Network no APK; eventos online/offline no navegador). */
@Injectable({ providedIn: 'root' })
export class NetworkService {
  readonly online = signal(true);

  async init(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.online.set(status.connected);
      await Network.addListener('networkStatusChange', (s) => this.online.set(s.connected));
    } catch {
      this.online.set(navigator.onLine);
      window.addEventListener('online', () => this.online.set(true));
      window.addEventListener('offline', () => this.online.set(false));
    }
  }
}
