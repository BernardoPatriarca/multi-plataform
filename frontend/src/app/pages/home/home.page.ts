import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  IonContent, IonIcon, IonSegment, IonSegmentButton, IonLabel, IonRefresher, IonRefresherContent, IonSkeletonText, IonButton
} from '@ionic/angular/standalone';
import { RelatorioService } from '../../core/services/relatorio.service';
import { AtividadeService } from '../../core/services/atividade.service';
import { AuthService } from '../../core/services/auth.service';
import { AcoesService } from '../../core/services/acoes.service';
import { NotificacaoService } from '../../core/services/notificacao.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { DashboardData, PERIODOS, PeriodoDashboard } from '../../core/models/relatorio.model';
import { Atividade } from '../../core/models/atividade.model';
import { Lancamento } from '../../core/models/lancamento.model';
import { FORMAS_PAGAMENTO } from '../../core/models/lancamento.model';
import {
  MESES, brl, classeChip, dataLocal, diaMes, diaRelativo, iniciais, percentual, rotuloChip, tempoRelativo, variacaoPercentual
} from '../../core/utils/formato';
import { FinanceiroChartComponent } from '../relatorios/components/financeiro-chart/financeiro-chart.component';

interface ItemAtencao {
  titulo: string;
  sub: string;
  icone: string;
  classe: string;
  rota: string;
  params: Record<string, string>;
}

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [
    CommonModule, RouterLink, FinanceiroChartComponent,
    IonContent, IonIcon, IonSegment, IonSegmentButton, IonLabel, IonRefresher, IonRefresherContent, IonSkeletonText, IonButton
  ]
})
export class HomePage implements OnDestroy {
  private relatorioService = inject(RelatorioService);
  private atividadeService = inject(AtividadeService);
  private router = inject(Router);
  auth = inject(AuthService);
  acoes = inject(AcoesService);
  notificacoes = inject(NotificacaoService);

  readonly periodos = PERIODOS;
  readonly brl = brl;
  readonly diaMes = diaMes;
  readonly diaRelativo = diaRelativo;
  readonly tempoRelativo = tempoRelativo;
  readonly rotuloChip = rotuloChip;
  readonly classeChip = classeChip;

  periodo = signal<PeriodoDashboard>('MES');
  dados = signal<DashboardData | null>(null);
  atividades = signal<Atividade[]>([]);
  carregando = signal(true);
  erro = signal(false);
  atualizadoEm = signal<Date | null>(null);

  private sub: Subscription;

  constructor() {
    this.sub = inject(MudancasService).de('lancamentos', 'produtos').subscribe(() => this.carregar());
  }

  ionViewWillEnter(): void {
    this.carregar();
  }

  primeiroNome = computed(() => (this.auth.currentUser()?.nome || '').split(' ')[0]);
  iniciaisUsuario = computed(() => iniciais(this.auth.currentUser()?.nome));

  saudacao(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  /** "dezembro de 2026", "últimos 7 dias", "4º trimestre de 2026", "2026" */
  descricaoPeriodo(d: DashboardData): string {
    const inicio = dataLocal(d.periodoInicio);
    switch (this.periodo()) {
      case '7D': return 'últimos 7 dias';
      case 'TRIMESTRE': return `${Math.floor(inicio.getMonth() / 3) + 1}º trimestre de ${inicio.getFullYear()}`;
      case 'ANO': return String(inicio.getFullYear());
      default: return `${MESES[inicio.getMonth()]} de ${inicio.getFullYear()}`;
    }
  }

  tituloSaldo(d: DashboardData): string {
    switch (this.periodo()) {
      case '7D': return 'Saldo dos últimos 7 dias';
      case 'TRIMESTRE': return 'Saldo do trimestre';
      case 'ANO': return `Saldo de ${dataLocal(d.periodoInicio).getFullYear()}`;
      default: return `Saldo de ${MESES[dataLocal(d.periodoInicio).getMonth()]}`;
    }
  }

  comparacao(d: DashboardData): string {
    const inicio = dataLocal(d.periodoInicio);
    switch (this.periodo()) {
      case '7D': return 'vs. 7 dias anteriores';
      case 'TRIMESTRE': return 'vs. trimestre anterior';
      case 'ANO': return `vs. ${inicio.getFullYear() - 1}`;
      default: return `vs. ${MESES[(inicio.getMonth() + 11) % 12]}`;
    }
  }

  variacao(atual: number, anterior: number): { texto: string; sobe: boolean } | null {
    const v = variacaoPercentual(Number(atual), Number(anterior));
    if (v === null || !isFinite(v)) return null;
    return { texto: percentual(Math.abs(v)), sobe: v >= 0 };
  }

  atencao(d: DashboardData): ItemAtencao[] {
    const itens: ItemAtencao[] = [];
    if (d.lancamentosVencidos > 0) {
      const primeira = d.contasVencidas[0];
      itens.push({
        titulo: `${d.lancamentosVencidos} ${d.lancamentosVencidos === 1 ? 'conta vencida' : 'contas vencidas'}`,
        sub: d.lancamentosVencidos === 1 && primeira ? `${primeira.descricao} · ${brl(primeira.valor)}` : `Total de ${brl(d.totalVencido)}`,
        icone: 'time-outline', classe: 'perigo', rota: '/tabs/financeiro', params: { situacao: 'vencidos' }
      });
    }
    if (d.lancamentosAVencer > 0) {
      itens.push({
        titulo: `${d.lancamentosAVencer} ${d.lancamentosAVencer === 1 ? 'conta vence' : 'contas vencem'} em 7 dias`,
        sub: `Total de ${brl(d.totalAVencer)}`,
        icone: 'calendar-outline', classe: 'alerta', rota: '/tabs/financeiro', params: { situacao: 'a-vencer' }
      });
    }
    if (d.totalProdutosEstoqueBaixo > 0) {
      const nomes = d.produtosEstoqueBaixo.slice(0, 2).map((p) => p.nome);
      const resto = d.totalProdutosEstoqueBaixo - nomes.length;
      itens.push({
        titulo: `${d.totalProdutosEstoqueBaixo} ${d.totalProdutosEstoqueBaixo === 1 ? 'produto abaixo' : 'produtos abaixo'} do mínimo`,
        sub: nomes.join(', ') + (resto > 0 ? ` e mais ${resto}` : ''),
        icone: 'warning-outline', classe: 'alerta', rota: '/tabs/estoque', params: { situacao: 'ABAIXO_MINIMO' }
      });
    }
    return itens;
  }

  proximosVencimentos(d: DashboardData): Lancamento[] {
    return d.contasAVencer.slice(0, 3);
  }

  formaLabel(l: Lancamento): string {
    return FORMAS_PAGAMENTO.find((f) => f.value === l.formaPagamento)?.label ?? 'Sem forma';
  }

  iconeAtividade(a: Atividade): { icone: string; classe: string } {
    if (a.acao === 'PAGAR') return { icone: 'checkmark-outline', classe: 'info' };
    if (a.acao === 'EXCLUIR') return { icone: 'trash-outline', classe: 'perigo' };
    if (a.acao === 'MOVIMENTAR') {
      return a.descricao.startsWith('Entrada')
        ? { icone: 'prumo-entrada', classe: 'entrada' }
        : a.descricao.startsWith('Saída') ? { icone: 'prumo-saida', classe: 'saida' } : { icone: 'prumo-movimentar', classe: 'neutro' };
    }
    return { icone: a.acao === 'CRIAR' ? 'add-outline' : 'create-outline', classe: 'neutro' };
  }

  irPara(item: ItemAtencao): void {
    this.router.navigate([item.rota], { queryParams: item.params });
  }

  mudarPeriodo(valor: unknown): void {
    this.periodo.set(valor as PeriodoDashboard);
    this.carregar();
  }

  editar(l: Lancamento): void {
    this.acoes.escolherEscopo('editar', l).then((escopo) => escopo && this.acoes.novoLancamento(l, escopo));
  }

  carregar(evento?: CustomEvent): void {
    if (!this.dados()) this.carregando.set(true);
    this.relatorioService.dashboard(this.periodo()).subscribe({
      next: (d) => {
        this.dados.set(d);
        this.carregando.set(false);
        this.erro.set(false);
        this.atualizadoEm.set(new Date());
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.carregando.set(false);
        this.erro.set(!this.dados());
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
    this.atividadeService.search({ size: 5 }).subscribe({
      next: (p) => this.atividades.set(p.content),
      error: () => undefined
    });
    if (evento) this.notificacoes.carregar();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
