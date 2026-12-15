import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonIcon, IonToggle,
  IonRadioGroup, IonRadio
} from '@ionic/angular/standalone';
import { ModoTema, OPCOES_TEMA, ThemeService } from '../../core/services/theme.service';
import { NotificacaoService } from '../../core/services/notificacao.service';
import { PlatformService } from '../../core/services/platform.service';
import { AcoesService } from '../../core/services/acoes.service';

@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [CommonModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonIcon, IonToggle, IonRadioGroup, IonRadio],
  template: `
    <ion-header class="ion-no-border so-mobile">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/mais" text="" aria-label="Voltar"></ion-back-button></ion-buttons>
        <ion-title>Configurações</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="pagina estreita">
        <header class="cabecalho-pagina so-web"><div><h1>Configurações</h1><p>Valem só para este aparelho.</p></div></header>

        <h2 class="grupo-data">Tema</h2>
        <ion-radio-group class="lista" [value]="theme.modo()" (ionChange)="mudarTema($event.detail.value)">
          <!-- O conteúdo do ion-radio é o próprio rótulo: a linha inteira fica clicável e acessível. -->
          <ion-radio class="opcao-tema" *ngFor="let o of opcoes" [value]="o.value" labelPlacement="start" justify="space-between">
            <span class="opcao-conteudo">
              <span class="icone-mov neutro"><ion-icon [name]="iconeTema(o.value)"></ion-icon></span>
              <span class="linha-texto">
                <span class="linha-titulo">{{ o.label }}</span>
                <span class="linha-sub" *ngIf="o.value === 'system'">Segue o tema do aparelho</span>
              </span>
            </span>
          </ion-radio>
        </ion-radio-group>

        <h2 class="grupo-data">Notificações</h2>
        <div class="lista">
          <div class="linha">
            <span class="icone-mov neutro"><ion-icon name="notifications-outline"></ion-icon></span>
            <span class="linha-texto">
              <span class="linha-titulo">Lembrete de vencimento</span>
              <span class="linha-sub">{{ platform.nativo ? 'Às 9h do dia anterior, para cada conta pendente' : 'Disponível no app Android. No navegador, use o sino.' }}</span>
            </span>
            <ion-toggle [checked]="platform.nativo && notificacoes.lembretesAtivos()" [disabled]="!platform.nativo || salvando()"
                        (ionChange)="mudarLembretes($event.detail.checked)" aria-label="Lembrete de vencimento"></ion-toggle>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .estreita { max-width: 720px; }
    .grupo-data:first-of-type { margin-top: 0; }
    ion-radio-group.lista { display: block; }
    ion-radio.opcao-tema {
      display: flex;
      width: 100%;
      min-height: 64px;
      padding: var(--space-3) var(--space-4);
    }
    ion-radio.opcao-tema + ion-radio.opcao-tema { border-top: 1px solid var(--borda); }
    ion-radio.opcao-tema::part(label) { flex: 1; min-width: 0; margin-inline-end: var(--space-3); }
    .opcao-conteudo { display: flex; align-items: center; gap: var(--space-3); min-width: 0; }
    .linha-texto { min-width: 0; }
    .linha-titulo { display: block; font-weight: 600; color: var(--text-strong); }
    .linha-sub { display: block; font-size: var(--text-sm); color: var(--text-muted); }
    ion-toggle { flex: none; }
  `]
})
export class ConfiguracoesPage {
  theme = inject(ThemeService);
  notificacoes = inject(NotificacaoService);
  platform = inject(PlatformService);
  private acoes = inject(AcoesService);

  readonly opcoes = OPCOES_TEMA;
  salvando = signal(false);

  iconeTema(modo: ModoTema): string {
    return modo === 'light' ? 'sunny-outline' : modo === 'dark' ? 'moon-outline' : 'contrast-outline';
  }

  mudarTema(valor: ModoTema): void {
    this.theme.setModo(valor);
  }

  async mudarLembretes(ativo: boolean): Promise<void> {
    this.salvando.set(true);
    const ok = await this.notificacoes.setLembretes(ativo);
    this.salvando.set(false);
    if (!ok) this.acoes.aviso('Permita as notificações do Prumo nas configurações do aparelho.', 'warning');
    else this.acoes.aviso(ativo ? 'Lembretes ligados.' : 'Lembretes desligados.');
  }
}
