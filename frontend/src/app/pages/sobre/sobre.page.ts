import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonIcon } from '@ionic/angular/standalone';
import { App } from '@capacitor/app';
import { PlatformService } from '../../core/services/platform.service';
import { environment } from '../../../environments/environment';

interface Recurso {
  nome: string;
  icone: string;
  disponivel: boolean;
  detalhe: string;
}

/** Versão, plataforma e quais recursos do aparelho o app consegue usar aqui. */
@Component({
  selector: 'app-sobre',
  standalone: true,
  imports: [CommonModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonIcon],
  template: `
    <ion-header class="ion-no-border so-mobile">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/mais" text="" aria-label="Voltar"></ion-back-button></ion-buttons>
        <ion-title>Sobre o app</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="pagina estreita">
        <header class="cabecalho-pagina so-web"><div><h1>Sobre o app</h1></div></header>

        <section class="card marca">
          <img class="logo-tema-claro" src="assets/brand/prumo-assinatura.svg" alt="Prumo" />
          <img class="logo-tema-escuro" src="assets/brand/prumo-assinatura-branca.svg" alt="Prumo" />
          <p>Estoque e finanças do seu negócio no prumo.</p>
        </section>

        <div class="lista">
          <div class="linha"><span class="linha-texto"><span class="linha-sub">Versão</span><span class="linha-titulo">{{ versao() }}</span></span></div>
          <div class="linha"><span class="linha-texto"><span class="linha-sub">Plataforma</span><span class="linha-titulo">{{ nomePlataforma }}</span></span></div>
          <div class="linha"><span class="linha-texto"><span class="linha-sub">Execução</span>
            <span class="linha-titulo">{{ platform.nativo ? 'App nativo (Capacitor)' : 'Navegador (web)' }}</span></span></div>
        </div>

        <h2 class="grupo-data">Recursos do aparelho</h2>
        <div class="lista">
          <div class="linha" *ngFor="let r of recursos">
            <span class="icone-mov" [class.entrada]="r.disponivel" [class.neutro]="!r.disponivel"><ion-icon [name]="r.icone"></ion-icon></span>
            <span class="linha-texto">
              <span class="linha-titulo">{{ r.nome }}</span>
              <span class="linha-sub">{{ r.detalhe }}</span>
            </span>
            <span class="chip" [class.chip-success]="r.disponivel" [class.chip-neutral]="!r.disponivel">
              {{ r.disponivel ? 'Disponível nesta plataforma' : 'Não disponível' }}
            </span>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .estreita { max-width: 720px; }
    .marca { padding: var(--space-6) var(--space-5); margin-bottom: var(--space-4); }
    .marca img { height: 36px; }
    .marca p { margin: var(--space-3) 0 0; color: var(--text-muted); }
    .linha .linha-sub + .linha-titulo { margin-top: 2px; }
    .linha-texto { display: flex; flex-direction: column; }
    .chip { white-space: normal; text-align: right; }
  `]
})
export class SobrePage implements OnInit {
  platform = inject(PlatformService);
  versao = signal(environment.versao);

  get nomePlataforma(): string {
    return { android: 'Android', ios: 'iOS', web: 'Web' }[this.platform.plataforma];
  }

  readonly recursos: Recurso[] = this.montarRecursos();

  async ngOnInit(): Promise<void> {
    if (this.platform.nativo) {
      try {
        const info = await App.getInfo();
        this.versao.set(`${info.version} (build ${info.build})`);
      } catch {
        // mantém a versão do build web
      }
    }
  }

  private montarRecursos(): Recurso[] {
    const p = this.platform;
    const nativo = p.nativo;
    const temBarcodeDetector = 'BarcodeDetector' in window;
    return [
      { nome: 'Câmera', icone: 'camera-outline', disponivel: nativo ? p.pluginDisponivel('Camera') : true,
        detalhe: nativo ? 'Foto do produto pela câmera ou galeria' : 'Foto do produto pelo seletor de arquivos' },
      { nome: 'Leitor de código de barras', icone: 'prumo-escanear',
        disponivel: nativo ? p.pluginDisponivel('BarcodeScanner') : temBarcodeDetector,
        detalhe: nativo ? 'ML Kit do Google' : temBarcodeDetector ? 'Câmera do navegador' : 'Neste navegador, digite o código' },
      { nome: 'Notificações', icone: 'notifications-outline', disponivel: nativo && p.pluginDisponivel('LocalNotifications'),
        detalhe: nativo ? 'Lembretes de vencimento no aparelho' : 'No navegador, só o sino do app' },
      { nome: 'Compartilhar', icone: 'share-outline', disponivel: nativo ? p.pluginDisponivel('Share') : 'share' in navigator,
        detalhe: 'Enviar relatórios exportados' },
      { nome: 'Arquivos', icone: 'document-text-outline', disponivel: nativo ? p.pluginDisponivel('Filesystem') : true,
        detalhe: nativo ? 'Salvar CSV e PDF no aparelho' : 'Download pelo navegador' },
      { nome: 'Rede', icone: 'cloud-offline-outline', disponivel: true, detalhe: 'Aviso de sem conexão e dados salvos' },
      { nome: 'Preferências', icone: 'settings-outline', disponivel: true, detalhe: 'Tema, lembretes e cache local' }
    ];
  }
}
