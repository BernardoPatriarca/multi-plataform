import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon, IonSpinner, IonSegment, IonSegmentButton, IonLabel, ModalController } from '@ionic/angular/standalone';
import { Subject, debounceTime, switchMap, map, catchError, of } from 'rxjs';
import { Produto, unidadeCurta } from '../../../core/models/produto.model';
import {
  MOTIVOS_MOVIMENTACAO, MotivoMovimentacao, TipoMovimentacao
} from '../../../core/models/movimentacao.model';
import { MovimentacaoService } from '../../../core/services/movimentacao.service';
import { ProdutoService } from '../../../core/services/produto.service';
import { AuthService } from '../../../core/services/auth.service';
import { numero } from '../../../core/utils/formato';

/**
 * Entrada / Saída / Ajuste de estoque. A quantidade do produto só muda por aqui.
 * Sem produto informado (atalho do Início), primeiro escolhe o produto.
 */
@Component({
  selector: 'app-movimentacao-sheet',
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonIcon, IonSpinner, IonSegment, IonSegmentButton, IonLabel],
  templateUrl: './movimentacao-sheet.component.html',
  styleUrls: ['./movimentacao-sheet.component.scss']
})
export class MovimentacaoSheetComponent implements OnInit {
  @Input() produto: Produto | null = null;
  @Input() tipo: TipoMovimentacao = 'ENTRADA';

  private modal = inject(ModalController);
  private movimentacaoService = inject(MovimentacaoService);
  private produtoService = inject(ProdutoService);
  auth = inject(AuthService);

  readonly numero = numero;
  readonly unidadeCurta = unidadeCurta;

  quantidade: number | null = null;
  motivo: MotivoMovimentacao = 'COMPRA';
  observacao = '';
  salvando = signal(false);
  erro = signal('');

  busca = '';
  opcoes = signal<Produto[]>([]);
  private buscas = new Subject<string>();

  constructor() {
    this.buscas.pipe(
      debounceTime(250),
      switchMap((t) => this.produtoService.search(t.trim(), '', '', 0, 8).pipe(map((p) => p.content), catchError(() => of([]))))
    ).subscribe((lista) => this.opcoes.set(lista.filter((p) => p.ativo)));
  }

  ngOnInit(): void {
    if (this.tipo === 'AJUSTE' && !this.auth.isAdmin()) this.tipo = 'ENTRADA';
    this.ajustarMotivo();
    if (!this.produto) this.buscas.next('');
  }

  get motivos() {
    return MOTIVOS_MOVIMENTACAO.filter((m) => m.tipos.includes(this.tipo));
  }

  get titulo(): string {
    return this.tipo === 'ENTRADA' ? 'Entrada de estoque' : this.tipo === 'SAIDA' ? 'Saída de estoque' : 'Ajuste de inventário';
  }

  /** Prévia do saldo depois de salvar. */
  get saldoDepois(): number | null {
    if (!this.produto || this.quantidade === null || isNaN(Number(this.quantidade))) return null;
    const atual = Number(this.produto.quantidadeEstoque);
    const q = Number(this.quantidade);
    return this.tipo === 'ENTRADA' ? atual + q : this.tipo === 'SAIDA' ? atual - q : q;
  }

  mudarTipo(valor: unknown): void {
    this.tipo = valor as TipoMovimentacao;
    this.ajustarMotivo();
    this.erro.set('');
  }

  private ajustarMotivo(): void {
    if (!this.motivos.some((m) => m.value === this.motivo)) this.motivo = this.motivos[0].value;
  }

  buscar(texto: string): void {
    this.busca = texto;
    this.buscas.next(texto);
  }

  escolher(p: Produto): void {
    this.produto = p;
  }

  trocarProduto(): void {
    this.produto = null;
    this.buscas.next(this.busca);
  }

  fechar(): void {
    this.modal.dismiss(null, 'cancel');
  }

  salvar(): void {
    if (!this.produto) return;
    const q = Number(this.quantidade);
    if (this.quantidade === null || isNaN(q) || q < 0 || (this.tipo !== 'AJUSTE' && q === 0)) {
      this.erro.set(this.tipo === 'AJUSTE' ? 'Informe o total contado.' : 'Informe uma quantidade maior que zero.');
      return;
    }
    if (this.tipo === 'SAIDA' && q > Number(this.produto.quantidadeEstoque)) {
      this.erro.set(`A saída é maior que o estoque disponível (${numero(this.produto.quantidadeEstoque)} ${unidadeCurta(this.produto.unidadeMedida)}).`);
      return;
    }
    this.salvando.set(true);
    this.erro.set('');
    this.movimentacaoService.registrar({
      produtoId: this.produto.id,
      tipo: this.tipo,
      quantidade: q,
      motivo: this.motivo,
      observacao: this.observacao.trim() || undefined
    }).subscribe({
      next: (mov) => {
        this.salvando.set(false);
        this.modal.dismiss(mov, 'saved');
      },
      error: (e) => {
        this.salvando.set(false);
        this.erro.set(e.error?.message || 'Não foi possível registrar a movimentação.');
      }
    });
  }
}
