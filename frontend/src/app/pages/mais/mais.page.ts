import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonIcon } from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';
import { NotificacaoService } from '../../core/services/notificacao.service';
import { AcoesService } from '../../core/services/acoes.service';
import { iniciais } from '../../core/utils/formato';

/** Aba "Mais" do celular: Usuários, Movimentações, Configurações, Sobre o app e Sair. */
@Component({
  selector: 'app-mais',
  standalone: true,
  imports: [CommonModule, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonIcon],
  template: `
    <ion-header class="ion-no-border so-mobile">
      <ion-toolbar><ion-title>Mais</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="pagina">
        <header class="cabecalho-pagina so-web"><div><h1>Mais</h1></div></header>

        <section class="card perfil">
          <span class="avatar-initials grande">{{ iniciaisUsuario() }}</span>
          <div>
            <strong>{{ auth.currentUser()?.nome }}</strong>
            <small>{{ auth.currentUser()?.login }} · {{ auth.isAdmin() ? 'Administrador' : 'Operador' }}</small>
          </div>
        </section>

        <div class="lista">
          <a class="linha clicavel" routerLink="/tabs/mais/usuarios" *ngIf="auth.isAdmin()">
            <span class="icone-mov info"><ion-icon name="people-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Usuários</span><span class="linha-sub">Contas, papéis e acesso</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </a>
          <a class="linha clicavel" routerLink="/tabs/mais/movimentacoes">
            <span class="icone-mov info"><ion-icon name="prumo-movimentar"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Movimentações</span><span class="linha-sub">Entradas, saídas e ajustes de estoque</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </a>
          <a class="linha clicavel" routerLink="/tabs/mais/atividade">
            <span class="icone-mov info"><ion-icon name="time-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Histórico de atividade</span><span class="linha-sub">Quem fez o quê e quando</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </a>
          <button type="button" class="linha clicavel" (click)="acoes.notificacoes()">
            <span class="icone-mov info"><ion-icon name="notifications-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Notificações</span>
              <span class="linha-sub">{{ notificacoes.naoLidas() ? notificacoes.naoLidas() + ' não lidas' : 'Nenhuma nova' }}</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </button>
        </div>

        <div class="lista">
          <a class="linha clicavel" routerLink="/tabs/mais/configuracoes">
            <span class="icone-mov neutro"><ion-icon name="settings-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Configurações</span><span class="linha-sub">Tema e notificações</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </a>
          <a class="linha clicavel" routerLink="/tabs/mais/sobre">
            <span class="icone-mov neutro"><ion-icon name="information-circle-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Sobre o app</span><span class="linha-sub">Versão e recursos do aparelho</span></span>
            <ion-icon class="seta" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
          </a>
          <button type="button" class="linha clicavel sair" (click)="sair()">
            <span class="icone-mov perigo"><ion-icon name="log-out-outline"></ion-icon></span>
            <span class="linha-texto"><span class="linha-titulo">Sair</span></span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .perfil { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4); margin-bottom: var(--space-4); }
    .perfil strong { display: block; color: var(--text-strong); font-size: var(--text-lg); }
    .perfil small { color: var(--text-muted); }
    .avatar-initials.grande { width: 52px; height: 52px; font-size: var(--text-lg); }
    .lista { margin-bottom: var(--space-4); }
    a.linha { text-decoration: none; }
    .sair .linha-titulo { color: var(--danger); }
  `]
})
export class MaisPage {
  auth = inject(AuthService);
  notificacoes = inject(NotificacaoService);
  acoes = inject(AcoesService);
  private router = inject(Router);

  iniciaisUsuario = computed(() => iniciais(this.auth.currentUser()?.nome));

  async sair(): Promise<void> {
    if (!(await this.acoes.confirmar('Sair do Prumo?', 'Você vai precisar entrar de novo com login e senha.', 'Sair'))) return;
    this.notificacoes.limpar();
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
