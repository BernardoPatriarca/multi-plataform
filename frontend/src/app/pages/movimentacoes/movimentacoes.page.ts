import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonBackButton, IonIcon, IonContent, IonSearchbar,
  IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSkeletonText, IonFab, IonFabButton
} from '@ionic/angular/standalone';
import { Movimentacao, rotuloMotivo, rotuloTipoMovimentacao } from '../../core/models/movimentacao.model';
import { unidadeCurta } from '../../core/models/produto.model';
import { MovimentacaoService } from '../../core/services/movimentacao.service';
import { AcoesService } from '../../core/services/acoes.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { diaMes, isoDe, numero } from '../../core/utils/formato';

@Component({
  selector: 'app-movimentacoes',
  standalone: true,
  templateUrl: './movimentacoes.page.html',
  styleUrls: ['./movimentacoes.page.scss'],
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonBackButton, IonIcon, IonContent, IonSearchbar,
    IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSkeletonText, IonFab, IonFabButton
  ]
})
export class MovimentacoesPage implements OnDestroy {
  private movimentacaoService = inject(MovimentacaoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  acoes = inject(AcoesService);

  readonly numero = numero;
  readonly unidadeCurta = unidadeCurta;
  readonly rotuloMotivo = rotuloMotivo;
  readonly rotuloTipo = rotuloTipoMovimentacao;

  itens = signal<Movimentacao[]>([]);
  carregando = signal(true);
  tipo = '';
  termo = '';
  inicio = '';
  fim = '';
  produtoId = 0;
  produtoNome = signal('');
  pagina = 0;
  ultimaPagina = true;

  private termos = new Subject<string>();
  private subs = new Subscription();

  constructor() {
    this.subs.add(this.route.queryParamMap.subscribe((q) => {
      this.produtoId = Number(q.get('produtoId') ?? 0);
      this.produtoNome.set(q.get('produto') ?? '');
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
    }
    this.movimentacaoService.search({
      produtoId: this.produtoId || undefined, tipo: this.tipo, termo: this.termo,
      inicio: this.inicio, fim: this.fim, page: this.pagina, size: 30
    }).subscribe({
      next: (p) => {
        this.itens.set(mais ? [...this.itens(), ...p.content] : p.content);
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

  mudarTipo(valor: unknown): void {
    this.tipo = (valor as string) ?? '';
    this.carregar();
  }

  buscar(t: string | null | undefined): void {
    this.termos.next((t ?? '').trim());
  }

  limparProduto(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  classe(m: Movimentacao): string {
    return m.variacao > 0 ? 'entrada' : m.variacao < 0 ? 'saida' : 'neutro';
  }

  icone(m: Movimentacao): string {
    return m.tipo === 'AJUSTE' ? 'prumo-movimentar' : m.tipo === 'ENTRADA' ? 'prumo-entrada' : 'prumo-saida';
  }

  variacao(m: Movimentacao): string {
    const sinal = m.variacao > 0 ? '+ ' : m.variacao < 0 ? '− ' : '';
    return `${sinal}${numero(Math.abs(m.variacao))} ${unidadeCurta(m.unidadeMedida)}`;
  }

  data(m: Movimentacao): string {
    const d = new Date(m.data);
    return `${diaMes(isoDe(d))} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
