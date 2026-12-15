import { Injectable, inject } from '@angular/core';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { PlatformService } from './platform.service';

/**
 * Teclado no APK: a WebView encolhe (resize "native") para o campo focado não ficar
 * escondido, e a barra de abas some enquanto o teclado está aberto (classe no <body>).
 */
@Injectable({ providedIn: 'root' })
export class TecladoService {
  private platform = inject(PlatformService);

  init(): void {
    if (!this.platform.nativo) return;
    Keyboard.setResizeMode({ mode: KeyboardResize.Native }).catch(() => undefined);
    Keyboard.addListener('keyboardWillShow', () => document.body.classList.add('teclado-aberto'));
    Keyboard.addListener('keyboardWillHide', () => document.body.classList.remove('teclado-aberto'));
  }
}
