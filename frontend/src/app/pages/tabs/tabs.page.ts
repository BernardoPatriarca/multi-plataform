import { Component, HostListener, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonSplitPane, IonMenu, IonContent, IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonButton
} from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { NotificacaoService } from '../../core/services/notificacao.service';
import { NetworkService } from '../../core/services/network.service';
import { AcoesService } from '../../core/services/acoes.service';
import { PlatformService } from '../../core/services/platform.service';
import { iniciais } from '../../core/utils/formato';

interface LinkMenu {
  rotulo: string;
  icone: string;
  rota: string;
  exato?: boolean;
  soAdmin?: boolean;
  badge?: () => number;
}

/**
 * Shell autenticado. ≥992px: menu lateral fixo (ion-split-pane) e barra superior com busca.
 * <992px: abas embaixo (Início, Financeiro, Estoque, Relatórios, Mais).
 */
@Component({
  selector: 'app-tabs',
  standalone: true,
  templateUrl: './tabs.page.html',
  styleUrls: ['./tabs.page.scss'],
  imports: [
    CommonModule, RouterLink, RouterLinkActive,
    IonSplitPane, IonMenu, IonContent, IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonButton
  ]
})
export class TabsPage implements OnInit {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  notificacoes = inject(NotificacaoService);
  network = inject(NetworkService);
  acoes = inject(AcoesService);
  private router = inject(Router);
  private platform = inject(PlatformService);

  readonly atalhoBusca = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

  readonly links: LinkMenu[] = [
    { rotulo: 'Início', icone: 'home-outline', rota: '/tabs/home', exato: true },
    { rotulo: 'Financeiro', icone: 'wallet-outline', rota: '/tabs/financeiro', badge: () => this.notificacoes.vencidas() },
    { rotulo: 'Estoque', icone: 'cube-outline', rota: '/tabs/estoque' },
    { rotulo: 'Movimentações', icone: 'prumo-movimentar', rota: '/tabs/mais/movimentacoes' },
    { rotulo: 'Relatórios', icone: 'bar-chart-outline', rota: '/tabs/relatorios' },
    { rotulo: 'Usuários', icone: 'people-outline', rota: '/tabs/mais/usuarios', soAdmin: true }
  ];

  linksVisiveis = computed(() => this.links.filter((l) => !l.soAdmin || this.auth.isAdmin()));
  iniciaisUsuario = computed(() => iniciais(this.auth.currentUser()?.nome));
  papelUsuario = computed(() => (this.auth.currentUser()?.papel === 'ADMIN' ? 'Administrador' : 'Operador'));

  ngOnInit(): void {
    this.auth.atualizarUsuario();
    this.notificacoes.carregar();
    this.notificacoes.reagendarLembretes();
  }

  /** Ctrl K / Cmd K abre a busca global (só faz sentido com teclado físico). */
  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.acoes.buscar();
    }
  }

  get leitorDisponivel(): boolean {
    return this.platform.nativo || 'mediaDevices' in navigator;
  }

  sair(): void {
    this.notificacoes.limpar();
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
