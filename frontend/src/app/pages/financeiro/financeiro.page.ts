import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSearchbar,
  IonFab, IonFabButton, IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel,
  IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonSkeletonText, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { FORMAS_PAGAMENTO, Lancamento, ResumoFinanceiro, STATUS_LANCAMENTO } from '../../core/models/lancamento.model';
import { LancamentoService } from '../../core/services/lancamento.service';
import { AcoesService } from '../../core/services/acoes.service';
import { AuthService } from '../../core/services/auth.service';
import { HapticsService } from '../../core/services/haptics.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { MESES, brl, chipStatus, classeChip, compacto, dataLocal, diaMes, diasAte, hojeIso, isoDe, rotuloChip } from '../../core/utils/formato';

type Situacao = '' | 'vencidos' | 'a-vencer';

interface Grupo {
  data: string;
  rotulo: string;
  itens: Lancamento[];
}

const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

@Component({
  selector: 'app-financeiro',
  standalone: true,
  templateUrl: './financeiro.page.html',
  styleUrls: ['./financeiro.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSearchbar,
    IonFab, IonFabButton, IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel,
    IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonSkeletonText, IonSelect, IonSelectOption
  ]
})
export class FinanceiroPage implements OnDestroy {
  private lancamentoService = inject(LancamentoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private haptics = inject(HapticsService);
  acoes = inject(AcoesService);
  auth = inject(AuthService);

  readonly brl = brl;
  readonly compacto = compacto;
  readonly diaMes = diaMes;
  readonly rotuloChip = rotuloChip;
  readonly classeChip = classeChip;
  readonly statusOpcoes = STATUS_LANCAMENTO;

  mes = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  tipo = signal<'' | 'RECEITA' | 'DESPESA'>('');
  status = signal('');
  termo = signal('');
  situacao = signal<Situacao>('');
  buscaAberta = signal(false);

  lancamentos = signal<Lancamento[]>([]);
  resumo = signal<ResumoFinanceiro | null>(null);
  carregando = signal(true);
  pagina = 0;
  ultimaPagina = true;

  private termos = new Subject<string>();
  private subs = new Subscription();

  constructor() {
    this.subs.add(this.route.queryParamMap.subscribe((q) => {
      const s = q.get('situacao');
      this.situacao.set(s === 'vencidos' || s === 'a-vencer' ? s : '');
      this.carregar();
    }));
    this.subs.add(this.termos.pipe(debounceTime(300), distinctUntilChanged()).subscribe((t) => {
      this.termo.set(t);
      this.carregar();
    }));
    this.subs.add(inject(MudancasService).de('lancamentos').subscribe(() => this.carregar()));
  }

  tituloMes = computed(() => {
    const m = this.mes();
    const nome = MESES[m.getMonth()];
    return `${nome[0].toUpperCase()}${nome.slice(1)} ${m.getFullYear()}`;
  });

  tituloSituacao = computed(() =>
    this.situacao() === 'vencidos' ? 'Contas vencidas' : this.situacao() === 'a-vencer' ? 'Vencem nos próximos 7 dias' : '');

  grupos = computed<Grupo[]>(() => {
    const mapa = new Map<string, Lancamento[]>();
    for (const l of this.lancamentos()) {
      const chave = l.dataVencimento ?? '';
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave)!.push(l);
    }
    return [...mapa.entries()].map(([data, itens]) => ({ data, rotulo: this.rotuloData(data), itens }));
  });

  private rotuloData(iso: string): string {
    if (!iso) return 'Sem vencimento';
    const dias = diasAte(iso);
    const base = diaMes(iso);
    if (dias === 0) return `Hoje, ${base}`;
    if (dias === 1) return `Amanhã, ${base}`;
    if (dias === -1) return `Ontem, ${base}`;
    return `${DIAS_SEMANA[dataLocal(iso).getDay()]}, ${base}`;
  }

  private intervalo(): { inicio?: string; fim?: string; status?: string } {
    if (this.situacao() === 'vencidos') return { status: 'VENCIDO' };
    if (this.situacao() === 'a-vencer') {
      const fim = new Date();
      fim.setDate(fim.getDate() + 7);
      return { status: 'PENDENTE', inicio: hojeIso(), fim: isoDe(fim) };
    }
    const m = this.mes();
    return { inicio: isoDe(m), fim: isoDe(new Date(m.getFullYear(), m.getMonth() + 1, 0)), status: this.status() || undefined };
  }

  carregar(evento?: CustomEvent, mais = false): void {
    if (!mais) {
      this.pagina = 0;
      if (!evento) this.carregando.set(true);
    }
    const i = this.intervalo();
    this.lancamentoService.search({
      termo: this.termo(), tipo: this.tipo(), status: i.status, inicio: i.inicio, fim: i.fim,
      page: this.pagina, size: 100, sort: 'dataVencimento,asc'
    }).subscribe({
      next: (p) => {
        this.lancamentos.set(mais ? [...this.lancamentos(), ...p.content] : p.content);
        this.ultimaPagina = p.last;
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
    if (!mais) {
      this.lancamentoService.resumo(i.inicio, i.fim).subscribe({ next: (r) => this.resumo.set(r), error: () => undefined });
    }
  }

  carregarMais(): void {
    this.pagina++;
    this.carregar(undefined, true);
  }

  mudarMes(delta: number): void {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + delta, 1));
    this.carregar();
  }

  mudarTipo(valor: unknown): void {
    this.tipo.set((valor as '' | 'RECEITA' | 'DESPESA') ?? '');
    this.carregar();
  }

  mudarStatus(valor: string): void {
    this.status.set(valor);
    this.carregar();
  }

  buscar(texto: string | null | undefined): void {
    this.termos.next((texto ?? '').trim());
  }

  limparSituacao(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  formaLabel(l: Lancamento): string {
    return FORMAS_PAGAMENTO.find((f) => f.value === l.formaPagamento)?.label ?? 'Sem forma';
  }

  /** "Vendas · Pix" ou "Parcela 2 de 3 · Boleto" */
  subtitulo(l: Lancamento): string {
    const primeiro = l.parcelaTotal && l.recorrencia === 'PARCELADO'
      ? `Parcela ${l.parcelaNumero} de ${l.parcelaTotal}`
      : l.categoria || 'Sem categoria';
    return `${primeiro} · ${this.formaLabel(l)}`;
  }

  podePagar(l: Lancamento): boolean {
    return l.status === 'PENDENTE' || l.status === 'VENCIDO';
  }

  podeExcluir(l: Lancamento): boolean {
    return this.auth.isAdmin() || l.status !== 'PAGO';
  }

  vencido(l: Lancamento): boolean {
    return chipStatus(l) === 'VENCIDO';
  }

  novo(): void {
    this.acoes.novoLancamento();
  }

  async editar(l: Lancamento, sliding?: IonItemSliding): Promise<void> {
    await sliding?.close();
    const escopo = await this.acoes.escolherEscopo('editar', l);
    if (escopo) this.acoes.novoLancamento(l, escopo);
  }

  async pagar(l: Lancamento, sliding?: IonItemSliding): Promise<void> {
    await sliding?.close();
    this.lancamentoService.pagar(l.id).subscribe(() => {
      this.haptics.sucesso();
      this.acoes.aviso(`${l.descricao} marcado como pago.`, 'success');
    });
  }

  async excluir(l: Lancamento, sliding?: IonItemSliding): Promise<void> {
    await sliding?.close();
    const escopo = await this.acoes.escolherEscopo('excluir', l);
    if (!escopo) return;
    this.lancamentoService.delete(l.id, escopo).subscribe(() => this.acoes.aviso('Lançamento excluído.'));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
