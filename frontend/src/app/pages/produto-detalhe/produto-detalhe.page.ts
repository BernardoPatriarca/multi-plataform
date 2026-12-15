import { Component, ElementRef, Input, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonBackButton, IonIcon, IonContent, IonSpinner,
  IonRefresher, IonRefresherContent, IonSkeletonText, ModalController, ActionSheetController
} from '@ionic/angular/standalone';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Produto, situacaoProduto, unidadeCurta } from '../../core/models/produto.model';
import { Movimentacao, rotuloMotivo, rotuloTipoMovimentacao } from '../../core/models/movimentacao.model';
import { ProdutoService } from '../../core/services/produto.service';
import { MovimentacaoService } from '../../core/services/movimentacao.service';
import { AcoesService } from '../../core/services/acoes.service';
import { AuthService } from '../../core/services/auth.service';
import { PlatformService } from '../../core/services/platform.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { HapticsService } from '../../core/services/haptics.service';
import { brl, diaMes, isoDe, numero, percentual } from '../../core/utils/formato';
import { ProdutoFormComponent } from '../estoque/produto-form/produto-form.component';

@Component({
  selector: 'app-produto-detalhe',
  standalone: true,
  templateUrl: './produto-detalhe.page.html',
  styleUrls: ['./produto-detalhe.page.scss'],
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonBackButton, IonIcon, IonContent, IonSpinner,
    IonRefresher, IonRefresherContent, IonSkeletonText
  ]
})
export class ProdutoDetalhePage implements OnDestroy {
  /** Vem da rota estoque/produto/:id (withComponentInputBinding). */
  @Input() set id(valor: string) {
    this.produtoId = Number(valor);
    this.carregar();
  }
  @ViewChild('arquivo') arquivo?: ElementRef<HTMLInputElement>;

  private produtoService = inject(ProdutoService);
  private movimentacaoService = inject(MovimentacaoService);
  private modal = inject(ModalController);
  private actionSheet = inject(ActionSheetController);
  private router = inject(Router);
  private platform = inject(PlatformService);
  private haptics = inject(HapticsService);
  acoes = inject(AcoesService);
  auth = inject(AuthService);

  readonly brl = brl;
  readonly numero = numero;
  readonly diaMes = diaMes;
  readonly unidadeCurta = unidadeCurta;
  readonly rotuloMotivo = rotuloMotivo;
  readonly rotuloTipo = rotuloTipoMovimentacao;

  produtoId = 0;
  produto = signal<Produto | null>(null);
  movimentacoes = signal<Movimentacao[]>([]);
  fotoUrl = signal<string | null>(null);
  enviandoFoto = signal(false);
  naoEncontrado = signal(false);

  private sub: Subscription;

  constructor() {
    this.sub = inject(MudancasService).de('produtos').subscribe(() => this.carregar());
  }

  carregar(evento?: CustomEvent): void {
    if (!this.produtoId) return;
    this.produtoService.findById(this.produtoId).subscribe({
      next: (p) => {
        const fotoMudou = p.fotoAtualizadaEm !== this.produto()?.fotoAtualizadaEm || !this.fotoUrl();
        this.produto.set(p);
        if (fotoMudou) this.carregarFoto(p);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (e) => {
        if (e.status === 404) this.naoEncontrado.set(true);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
    this.movimentacaoService.search({ produtoId: this.produtoId, size: 8 }).subscribe({
      next: (p) => this.movimentacoes.set(p.content),
      error: () => undefined
    });
  }

  private carregarFoto(p: Produto): void {
    this.liberarFoto();
    if (!p.temFoto) return;
    this.produtoService.foto(p.id).subscribe({
      next: (blob) => this.fotoUrl.set(URL.createObjectURL(blob)),
      error: () => undefined
    });
  }

  private liberarFoto(): void {
    const url = this.fotoUrl();
    if (url) URL.revokeObjectURL(url);
    this.fotoUrl.set(null);
  }

  situacao(p: Produto) {
    return situacaoProduto(p);
  }

  rotuloSituacao(p: Produto): string {
    return { NORMAL: 'Normal', ABAIXO_MINIMO: 'Abaixo do mínimo', SEM_ESTOQUE: 'Sem estoque', INATIVO: 'Inativo' }[situacaoProduto(p)];
  }

  classeSituacao(p: Produto): string {
    return { NORMAL: 'chip-success', ABAIXO_MINIMO: 'chip-warning', SEM_ESTOQUE: 'chip-danger', INATIVO: 'chip-neutral' }[situacaoProduto(p)];
  }

  margem(p: Produto): string | null {
    const venda = Number(p.precoVenda);
    if (!venda) return null;
    return percentual(((venda - Number(p.precoCusto)) / venda) * 100);
  }

  classeMov(m: Movimentacao): string {
    return m.variacao > 0 ? 'entrada' : m.variacao < 0 ? 'saida' : 'neutro';
  }

  iconeMov(m: Movimentacao): string {
    return m.tipo === 'AJUSTE' ? 'prumo-movimentar' : m.tipo === 'ENTRADA' ? 'prumo-entrada' : 'prumo-saida';
  }

  tituloMov(m: Movimentacao): string {
    return m.tipo === 'AJUSTE' ? 'Ajuste de inventário' : `${this.rotuloTipo(m.tipo)} · ${this.rotuloMotivo(m.motivo).toLowerCase()}`;
  }

  variacaoMov(m: Movimentacao, p: Produto): string {
    const sinal = m.variacao > 0 ? '+ ' : m.variacao < 0 ? '− ' : '';
    return `${sinal}${numero(Math.abs(m.variacao))} ${unidadeCurta(p.unidadeMedida)}`;
  }

  dataMov(m: Movimentacao): string {
    return diaMes(isoDe(new Date(m.data)));
  }

  async editar(): Promise<void> {
    const m = await this.modal.create({ component: ProdutoFormComponent, componentProps: { produto: this.produto() } });
    await m.present();
    const { role } = await m.onWillDismiss();
    if (role === 'saved') {
      this.haptics.sucesso();
      this.acoes.aviso('Produto atualizado.');
    }
  }

  async excluir(): Promise<void> {
    const p = this.produto();
    if (!p) return;
    const ok = await this.acoes.confirmar('Excluir produto?',
      `"${p.nome}" e todo o histórico de movimentações serão excluídos. Para só tirar da lista, marque como inativo.`, 'Excluir');
    if (!ok) return;
    this.produtoService.delete(p.id).subscribe(() => {
      this.acoes.aviso('Produto excluído.');
      this.router.navigate(['/tabs/estoque'], { replaceUrl: true });
    });
  }

  // ------------------------------------------------------------------ foto

  async trocarFoto(): Promise<void> {
    if (!this.platform.nativo) {
      this.arquivo?.nativeElement.click();
      return;
    }
    const botoes = [
      { text: 'Tirar foto', handler: () => this.capturar(CameraSource.Camera) },
      { text: 'Escolher da galeria', handler: () => this.capturar(CameraSource.Photos) }
    ];
    if (this.produto()?.temFoto) botoes.push({ text: 'Remover foto', handler: () => this.removerFoto() } as never);
    const sheet = await this.actionSheet.create({ header: 'Foto do produto', buttons: [...botoes, { text: 'Cancelar', role: 'cancel' } as never] });
    await sheet.present();
  }

  private async capturar(fonte: CameraSource): Promise<void> {
    try {
      const foto = await Camera.getPhoto({ source: fonte, resultType: CameraResultType.Uri, quality: 85, width: 1600, correctOrientation: true });
      if (!foto.webPath) return;
      const blob = await (await fetch(foto.webPath)).blob();
      this.enviar(blob, `foto.${foto.format || 'jpeg'}`);
    } catch {
      // usuário cancelou ou negou a permissão
    }
  }

  arquivoEscolhido(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      this.acoes.aviso('Use uma imagem JPEG, PNG ou WebP.', 'danger');
      return;
    }
    if (arquivo.size > 2 * 1024 * 1024) {
      this.acoes.aviso('A foto deve ter no máximo 2 MB.', 'danger');
      return;
    }
    this.enviar(arquivo, arquivo.name);
  }

  private enviar(blob: Blob, nome: string): void {
    this.enviandoFoto.set(true);
    this.produtoService.enviarFoto(this.produtoId, blob, nome).subscribe({
      next: () => {
        this.enviandoFoto.set(false);
        this.haptics.sucesso();
        this.acoes.aviso('Foto atualizada.');
      },
      error: () => this.enviandoFoto.set(false)
    });
  }

  removerFoto(): void {
    this.produtoService.removerFoto(this.produtoId).subscribe(() => this.acoes.aviso('Foto removida.'));
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    this.liberarFoto();
  }
}
