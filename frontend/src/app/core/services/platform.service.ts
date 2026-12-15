import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

export type PlataformaApp = 'web' | 'android' | 'ios';

/**
 * Ponto único para decidir o que é nativo (APK/iOS) e o que é web.
 * Componentes e serviços consultam este serviço em vez de espalhar
 * verificações de plataforma pelo código.
 */
@Injectable({ providedIn: 'root' })
export class PlatformService {

  readonly plataforma: PlataformaApp = Capacitor.getPlatform() as PlataformaApp;

  readonly nativo: boolean = Capacitor.isNativePlatform();

  get web(): boolean {
    return !this.nativo;
  }

  get android(): boolean {
    return this.plataforma === 'android';
  }

  pluginDisponivel(nome: string): boolean {
    return Capacitor.isPluginAvailable(nome);
  }
}
