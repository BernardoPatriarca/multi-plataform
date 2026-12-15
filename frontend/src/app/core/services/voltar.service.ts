import { Injectable, NgZone, inject } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { AlertController, MenuController, ModalController } from '@ionic/angular/standalone';
import { PlatformService } from './platform.service';

const RAIZES = ['/tabs/home', '/login'];
const ABAS = ['/tabs/financeiro', '/tabs/estoque', '/tabs/relatorios', '/tabs/mais'];

/**
 * Botão voltar do Android: fecha alerta/modal/sheet aberto; senão volta uma tela;
 * nas abas principais vai para o Início; no Início (ou login) pergunta antes de sair do app.
 * O tratamento padrão do Ionic fica desligado (hardwareBackButton: false em main.ts).
 */
@Injectable({ providedIn: 'root' })
export class VoltarService {
  private platform = inject(PlatformService);
  private router = inject(Router);
  private location = inject(Location);
  private zone = inject(NgZone);
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private menu = inject(MenuController);
  private confirmandoSaida = false;

  init(): void {
    if (!this.platform.android) return;
    App.addListener('backButton', () => this.zone.run(() => this.voltar()));
  }

  private async voltar(): Promise<void> {
    const alerta = await this.alert.getTop();
    if (alerta) {
      await alerta.dismiss(null, 'cancel');
      return;
    }
    const modal = await this.modal.getTop();
    if (modal) {
      await modal.dismiss(null, 'cancel');
      return;
    }
    if (await this.menu.isOpen()) {
      await this.menu.close();
      return;
    }

    const url = this.router.url.split('?')[0];
    if (RAIZES.includes(url)) {
      await this.confirmarSaida();
    } else if (ABAS.includes(url)) {
      this.router.navigateByUrl('/tabs/home');
    } else {
      this.location.back();
    }
  }

  private async confirmarSaida(): Promise<void> {
    if (this.confirmandoSaida) return;
    this.confirmandoSaida = true;
    const alerta = await this.alert.create({
      header: 'Sair do Prumo?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Sair', handler: () => App.exitApp() }
      ]
    });
    alerta.onDidDismiss().then(() => (this.confirmandoSaida = false));
    await alerta.present();
  }
}
