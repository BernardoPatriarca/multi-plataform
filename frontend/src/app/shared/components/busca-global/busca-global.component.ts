import { Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonSpinner, ModalController } from '@ionic/angular/standalone';
import { Subject, Subscription, catchError, debounceTime, distinctUntilChanged, forkJoin, map, of, switchMap } from 'rxjs';
import { ProdutoService } from '../../../core/services/produto.service';
import { LancamentoService } from '../../../core/services/lancamento.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { AuthService } from '../../../core/services/auth.service';
import { AcoesService } from '../../../core/services/acoes.service';
import { Produto } from '../../../core/models/produto.model';
import { Lancamento } from '../../../core/models/lancamento.model';
import { Usuario } from '../../../core/models/usuario.model';
import { brl, diaMes, iniciais, numero } from '../../../core/utils/formato';
import { unidadeCurta } from '../../../core/models/produto.model';

interface Resultado {
  produtos: Produto[];
  lancamentos: Lancamento[];
  usuarios: Usuario[];
}

const VAZIO: Resultado = { produtos: [], lancamentos: [], usuarios: [] };

/** Busca global (Ctrl K / ⌘ K): produtos por nome/código/código de barras, lançamentos por descrição, usuários por nome. */
@Component({
  selector: 'app-busca-global',
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, IonSpinner],
  templateUrl: './busca-global.component.html',
  styleUrls: ['./busca-global.component.scss']
})
export class BuscaGlobalComponent implements OnDestroy {
  @ViewChild('campo', { static: true }) campo!: ElementRef<HTMLInputElement>;

  private modal = inject(ModalController);
  private router = inject(Router);
  private produtoService = inject(ProdutoService);
  private lancamentoService = inject(LancamentoService);
  private usuarioService = inject(UsuarioService);
  private auth = inject(AuthService);
  private acoes = inject(AcoesService);

  readonly brl = brl;
  readonly diaMes = diaMes;
  readonly iniciais = iniciais;
  readonly numero = numero;
  readonly unidadeCurta = unidadeCurta;

  termo = signal('');
  buscando = signal(false);
  resultado = signal<Resultado>(VAZIO);

  private termos = new Subject<string>();
  private sub: Subscription;

  constructor() {
    this.sub = this.termos.pipe(
      map((t) => t.trim()),
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((t) => {
        if (t.length < 2) {
          this.buscando.set(false);
          return of(VAZIO);
        }
        this.buscando.set(true);
        return forkJoin({
          produtos: this.produtoService.search(t, '', '', 0, 5).pipe(map((p) => p.content), catchError(() => of([]))),
          lancamentos: this.lancamentoService.search({ termo: t, size: 5, sort: 'dataVencimento,desc' })
            .pipe(map((p) => p.content), catchError(() => of([]))),
          usuarios: this.auth.isAdmin()
            ? this.usuarioService.search(t, '', 0, 5).pipe(map((p) => p.content), catchError(() => of([])))
            : of([] as Usuario[])
        });
      })
    ).subscribe((r) => {
      this.resultado.set(r);
      this.buscando.set(false);
    });
  }

  ionViewDidEnter(): void {
    this.campo.nativeElement.focus();
  }

  digitar(valor: string): void {
    this.termo.set(valor);
    this.termos.next(valor);
  }

  get total(): number {
    const r = this.resultado();
    return r.produtos.length + r.lancamentos.length + r.usuarios.length;
  }

  fechar(): void {
    this.modal.dismiss();
  }

  async abrirProduto(p: Produto): Promise<void> {
    await this.modal.dismiss();
    this.router.navigate(['/tabs/estoque/produto', p.id]);
  }

  async abrirLancamento(l: Lancamento): Promise<void> {
    await this.modal.dismiss();
    const escopo = await this.acoes.escolherEscopo('editar', l);
    if (escopo) this.acoes.novoLancamento(l, escopo);
  }

  async abrirUsuario(u: Usuario): Promise<void> {
    await this.modal.dismiss();
    this.router.navigate(['/tabs/mais/usuarios'], { queryParams: { busca: u.nome } });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
