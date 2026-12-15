import { Component, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { ThemeService } from './core/services/theme.service';
import { NetworkService } from './core/services/network.service';
import { VoltarService } from './core/services/voltar.service';
import { TecladoService } from './core/services/teclado.service';
import { NotificacaoService } from './core/services/notificacao.service';

/** Telas cujo topo é azul-marinho no celular; nas demais a barra de status acompanha a barra do app. */
const ROTAS_TOPO_MARCA = ['/tabs/home'];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `
})
export class AppComponent {
  private themeService = inject(ThemeService);
  private router = inject(Router);

  constructor() {
    this.themeService.init();
    inject(NetworkService).init();
    inject(VoltarService).init();
    inject(TecladoService).init();
    inject(NotificacaoService).init();

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        const url = e.urlAfterRedirects.split('?')[0];
        const marca = ROTAS_TOPO_MARCA.includes(url);
        this.themeService.setTopo(marca ? 'marca' : 'superficie');
      });
  }
}
