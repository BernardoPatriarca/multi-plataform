import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, ModalController } from '@ionic/angular/standalone';
import { NotificacaoService } from '../../../core/services/notificacao.service';
import { Notificacao } from '../../../core/models/notificacao.model';

/** Central do sino: vencidas, a vencer em 7 dias e estoque baixo. */
@Component({
  selector: 'app-notificacoes',
  standalone: true,
  imports: [CommonModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-title>Notificações</ion-title>
        <ion-buttons slot="end">
          <ion-button *ngIf="servico.naoLidas() > 0" (click)="servico.marcarTodasComoLidas()">Marcar todas</ion-button>
          <ion-button (click)="fechar()" aria-label="Fechar">
            <ion-icon name="close-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="empty-state" *ngIf="!servico.itens().length">
        <ion-icon name="checkmark-circle-outline"></ion-icon>
        <p>Tudo em dia. Contas vencidas, vencimentos da semana e estoque baixo aparecem aqui.</p>
      </div>
      <div class="lista-notif">
        <div class="notif" *ngFor="let n of servico.itens()" [class.lida]="n.lida">
          <button type="button" class="linha clicavel" (click)="abrir(n)">
            <span class="icone-mov" [ngClass]="classe(n)"><ion-icon [name]="icone(n)"></ion-icon></span>
            <span class="linha-texto">
              <span class="linha-titulo">{{ n.titulo }}</span>
              <span class="linha-sub">{{ n.descricao }}</span>
            </span>
            <span class="nao-lida" *ngIf="!n.lida" aria-label="Não lida"></span>
          </button>
          <button type="button" class="marcar" *ngIf="!n.lida" (click)="servico.marcarComoLida(n.id)">Marcar como lida</button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    ion-content { --background: var(--surface-card); }
    .lista-notif { padding: 0 var(--space-2) var(--space-6); }
    .notif { border-bottom: 1px solid var(--borda); padding-bottom: var(--space-1); }
    .notif.lida .linha-titulo { font-weight: 500; color: var(--text-body); }
    .linha { border-radius: var(--radius-md); }
    .nao-lida { width: 8px; height: 8px; border-radius: 50%; background: var(--prumo-blue); flex: none; }
    .marcar {
      margin-left: 68px; min-height: 36px; padding: 0 var(--space-2); border: 0; background: none;
      color: var(--prumo-blue); font: inherit; font-size: var(--text-sm); font-weight: 600; cursor: pointer;
    }
  `]
})
export class NotificacoesComponent {
  servico = inject(NotificacaoService);
  private modal = inject(ModalController);
  private router = inject(Router);

  icone(n: Notificacao): string {
    return n.tipo === 'ESTOQUE_BAIXO' ? 'warning-outline' : n.tipo === 'VENCIDO' ? 'time-outline' : 'calendar-outline';
  }

  classe(n: Notificacao): string {
    return n.tipo === 'VENCIDO' ? 'perigo' : 'alerta';
  }

  async abrir(n: Notificacao): Promise<void> {
    this.servico.marcarComoLida(n.id);
    await this.modal.dismiss();
    if (n.tipo === 'ESTOQUE_BAIXO' && n.entidadeId) {
      this.router.navigate(['/tabs/estoque/produto', n.entidadeId]);
    } else {
      this.router.navigate(['/tabs/financeiro'], { queryParams: { situacao: n.tipo === 'VENCIDO' ? 'vencidos' : 'a-vencer' } });
    }
  }

  fechar(): void {
    this.modal.dismiss();
  }
}
