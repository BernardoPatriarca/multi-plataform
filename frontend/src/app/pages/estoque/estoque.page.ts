import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSearchbar, IonFab, IonFabButton,
  IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSkeletonText, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import {
  Produto, ProdutoContagem, SituacaoFiltro, SituacaoProduto, situacaoProduto, unidadeCurta
} from '../../core/models/produto.model';
import { ProdutoService } from '../../core/services/produto.service';
import { RelatorioService } from '../../core/services/relatorio.service';
import { AcoesService } from '../../core/services/acoes.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { brl, numero } from '../../core/utils/formato';

const SITUACOES: SituacaoFiltro[] = ['', 'ABAIXO_MINIMO', 'SEM_ESTOQUE', 'INATIVOS'];

@Component({
  selector: 'app-estoque',
  standalone: true,
  templateUrl: './estoque.page.html',
  styleUrls: ['./estoque.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSearchbar, IonFab, IonFabButton,
    IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSkeletonText, IonSelect, IonSelectOption
  ]
})
export class EstoquePage implements OnDestroy {
  private produtoService = inject(ProdutoService);
  private relatorioService = inject(RelatorioService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  acoes = inject(AcoesService);

  readonly brl = brl;
  readonly numero = numero;
  readonly unidadeCurta = unidadeCurta;

  produtos = signal<Produto[]>([]);
  contagem = signal<ProdutoContagem | null>(null);
  categorias = signal<string[]>([]);
  valorCusto = signal<number | null>(null);
  carregando = signal(true);

  termo = '';
  categoria = '';
  situacao = signal<SituacaoFiltro>('');
  pagina = 0;
  ultimaPagina = true;

  private termos = new Subject<string>();
  private subs = new Subscription();

  constructor() {
    this.subs.add(this.route.queryParamMap.subscribe((q) => {
      const s = (q.get('situacao') ?? '') as SituacaoFiltro;
      this.situacao.set(SITUACOES.includes(s) ? s : '');
      this.carregar();
    }));
    this.subs.add(this.termos.pipe(debounceTime(300), distinctUntilChanged()).subscribe((t) => {
      this.termo = t;
      this.carregar();
    }));
    this.subs.add(inject(MudancasService).de('produtos').subscribe(() => this.carregar()));
  }

  carregar(evento?: CustomEvent, mais = false): void {
    if (!mais) {
      this.pagina = 0;
      if (!evento) this.carregando.set(true);
      this.produtoService.contagem().subscribe({ next: (c) => this.contagem.set(c), error: () => undefined });
      this.produtoService.categorias().subscribe({ next: (c) => this.categorias.set(c), error: () => undefined });
      this.relatorioService.dashboard('MES').subscribe({ next: (d) => this.valorCusto.set(d.valorCustoEstoque), error: () => undefined });
    }
    this.produtoService.search(this.termo, this.categoria, this.situacao(), this.pagina, 30).subscribe({
      next: (p) => {
        this.produtos.set(mais ? [...this.produtos(), ...p.content] : p.content);
        this.ultimaPagina = p.last;
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
  }

  carregarMais(): void {
    this.pagina++;
    this.carregar(undefined, true);
  }

  buscar(texto: string | null | undefined): void {
    this.termos.next((texto ?? '').trim());
  }

  mudarCategoria(valor: string): void {
    this.categoria = valor ?? '';
    this.carregar();
  }

  mudarSituacao(valor: unknown): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: valor ? { situacao: valor } : {} });
  }

  situacaoDe(p: Produto): SituacaoProduto {
    return situacaoProduto(p);
  }

  rotuloSituacao(p: Produto): string {
    return { NORMAL: 'Normal', ABAIXO_MINIMO: 'Abaixo do mínimo', SEM_ESTOQUE: 'Sem estoque', INATIVO: 'Inativo' }[situacaoProduto(p)];
  }

  classeSituacao(p: Produto): string {
    return { NORMAL: 'chip-success', ABAIXO_MINIMO: 'chip-warning', SEM_ESTOQUE: 'chip-danger', INATIVO: 'chip-neutral' }[situacaoProduto(p)];
  }

  /** Preenchimento da barra: estoque em relação ao dobro do mínimo (no mínimo exato, meia barra). */
  barra(p: Produto): number {
    const min = Number(p.estoqueMinimo);
    const qtd = Number(p.quantidadeEstoque);
    if (qtd <= 0) return 0;
    if (min <= 0) return 100;
    return Math.min(100, Math.max(4, (qtd / (min * 2)) * 100));
  }

  classeBarra(p: Produto): string {
    const s = situacaoProduto(p);
    return s === 'SEM_ESTOQUE' ? 'zerado' : s === 'ABAIXO_MINIMO' ? 'baixo' : '';
  }

  abrir(p: Produto): void {
    this.router.navigate(['/tabs/estoque/produto', p.id]);
  }

  movimentar(p: Produto, evento: Event): void {
    evento.stopPropagation();
    this.acoes.movimentar(p, 'ENTRADA');
  }

  async novo(): Promise<void> {
    const p = await this.acoes.novoProduto();
    if (p) this.abrir(p);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
