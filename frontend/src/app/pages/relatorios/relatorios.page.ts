import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonRefresher, IonRefresherContent,
  IonSkeletonText, IonSegment, IonSegmentButton, IonLabel
} from '@ionic/angular/standalone';
import { RelatorioService } from '../../core/services/relatorio.service';
import { AcoesService } from '../../core/services/acoes.service';
import { DashboardData, PERIODOS, PeriodoDashboard } from '../../core/models/relatorio.model';
import { brl, numero, percentual, variacaoPercentual } from '../../core/utils/formato';
import { FinanceiroChartComponent } from './components/financeiro-chart/financeiro-chart.component';
import { CategoriaDonutComponent } from './components/categoria-donut/categoria-donut.component';

@Component({
  selector: 'app-relatorios',
  standalone: true,
  templateUrl: './relatorios.page.html',
  styleUrls: ['./relatorios.page.scss'],
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonRefresher, IonRefresherContent,
    IonSkeletonText, IonSegment, IonSegmentButton, IonLabel,
    FinanceiroChartComponent, CategoriaDonutComponent
  ]
})
export class RelatoriosPage {
  private relatorioService = inject(RelatorioService);
  acoes = inject(AcoesService);

  readonly periodos = PERIODOS;
  readonly brl = brl;
  readonly numero = numero;

  periodo = signal<PeriodoDashboard>('MES');
  dados = signal<DashboardData | null>(null);
  carregando = signal(true);

  ionViewWillEnter(): void {
    this.carregar();
  }

  mudarPeriodo(valor: unknown): void {
    this.periodo.set(valor as PeriodoDashboard);
    this.carregar();
  }

  variacao(atual: number, anterior: number): { texto: string; sobe: boolean } | null {
    const v = variacaoPercentual(Number(atual), Number(anterior));
    if (v === null || !isFinite(v)) return null;
    return { texto: percentual(Math.abs(v)), sobe: v >= 0 };
  }

  carregar(evento?: CustomEvent): void {
    if (!this.dados()) this.carregando.set(true);
    this.relatorioService.dashboard(this.periodo()).subscribe({
      next: (d) => {
        this.dados.set(d);
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
  }
}
