import { Injectable, inject } from '@angular/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { PlatformService } from './platform.service';

/** Vibração leve ao salvar, ler um código e marcar como pago (só no aparelho). */
@Injectable({ providedIn: 'root' })
export class HapticsService {
  private platform = inject(PlatformService);

  leve(): void {
    if (this.platform.nativo) Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
  }

  sucesso(): void {
    if (this.platform.nativo) Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
  }
}
