import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { IonButton, IonIcon, IonSpinner, ModalController } from '@ionic/angular/standalone';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import type { PluginListenerHandle } from '@capacitor/core';
import { Produto, unidadeCurta } from '../../../core/models/produto.model';
import { ProdutoService } from '../../../core/services/produto.service';
import { PlatformService } from '../../../core/services/platform.service';
import { AcoesService } from '../../../core/services/acoes.service';
import { HapticsService } from '../../../core/services/haptics.service';
import { numero } from '../../../core/utils/formato';

type Estado = 'iniciando' | 'camera' | 'manual' | 'buscando' | 'encontrado' | 'nao-encontrado';

interface DetectorDeCodigo {
  detect(fonte: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/**
 * Leitor de código de barras.
 * APK: ML Kit (@capacitor-mlkit/barcode-scanning) com a câmera atrás da WebView transparente.
 * Web: câmera + BarcodeDetector quando o navegador tem; senão, digitação do código.
 */
@Component({
  selector: 'app-leitor',
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonIcon, IonSpinner],
  templateUrl: './leitor.component.html',
  styleUrls: ['./leitor.component.scss']
})
export class LeitorComponent implements OnInit, OnDestroy {
  @ViewChild('video') video?: ElementRef<HTMLVideoElement>;

  private modal = inject(ModalController);
  private router = inject(Router);
  private produtoService = inject(ProdutoService);
  private platform = inject(PlatformService);
  private acoes = inject(AcoesService);
  private haptics = inject(HapticsService);

  readonly numero = numero;
  readonly unidadeCurta = unidadeCurta;

  estado = signal<Estado>('iniciando');
  aviso = signal('');
  lanterna = signal(false);
  lanternaDisponivel = signal(false);
  codigo = '';
  produto = signal<Produto | null>(null);

  private listener?: PluginListenerHandle;
  private stream?: MediaStream;
  private loop?: ReturnType<typeof setTimeout>;
  private ativo = true;

  ngOnInit(): void {
    this.iniciar();
  }

  private async iniciar(): Promise<void> {
    this.produto.set(null);
    this.estado.set('iniciando');
    if (this.platform.nativo) {
      await this.iniciarNativo();
    } else {
      await this.iniciarWeb();
    }
  }

  // ------------------------------------------------------------------ APK

  private async iniciarNativo(): Promise<void> {
    try {
      let permissao = await BarcodeScanner.checkPermissions();
      if (permissao.camera !== 'granted') permissao = await BarcodeScanner.requestPermissions();
      if (permissao.camera !== 'granted') {
        this.irParaManual('Sem permissão para usar a câmera. Libere em Configurações do aparelho ou digite o código.');
        return;
      }
      document.body.classList.add('leitor-ativo');
      this.listener = await BarcodeScanner.addListener('barcodeScanned', (e) => this.lido(e.barcode.rawValue));
      await BarcodeScanner.startScan();
      this.lanternaDisponivel.set((await BarcodeScanner.isTorchAvailable()).available);
      this.estado.set('camera');
    } catch {
      this.pararNativo();
      this.irParaManual('Não foi possível abrir a câmera. Digite o código.');
    }
  }

  private async pararNativo(): Promise<void> {
    document.body.classList.remove('leitor-ativo');
    await this.listener?.remove();
    this.listener = undefined;
    await BarcodeScanner.stopScan().catch(() => undefined);
  }

  // ------------------------------------------------------------------ Web

  private async iniciarWeb(): Promise<void> {
    const Detector = (window as unknown as { BarcodeDetector?: new () => DetectorDeCodigo }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      this.irParaManual('Este navegador não lê códigos pela câmera. Digite o código de barras ou o código do produto.');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      this.estado.set('camera');
      await new Promise((r) => setTimeout(r));
      const video = this.video!.nativeElement;
      video.srcObject = this.stream;
      await video.play();
      const trilha = this.stream.getVideoTracks()[0];
      const capacidades = (trilha.getCapabilities?.() ?? {}) as { torch?: boolean };
      this.lanternaDisponivel.set(!!capacidades.torch);
      const detector = new Detector();
      const procurar = async () => {
        if (!this.ativo || this.estado() !== 'camera') return;
        try {
          const achados = await detector.detect(video);
          if (achados.length) {
            this.lido(achados[0].rawValue);
            return;
          }
        } catch {
          // quadro ainda não pronto
        }
        this.loop = setTimeout(procurar, 250);
      };
      procurar();
    } catch {
      this.pararWeb();
      this.irParaManual('Sem acesso à câmera. Digite o código de barras ou o código do produto.');
    }
  }

  private pararWeb(): void {
    clearTimeout(this.loop);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
  }

  // ------------------------------------------------------------------ comum

  private async parar(): Promise<void> {
    if (this.platform.nativo) await this.pararNativo();
    else this.pararWeb();
  }

  private irParaManual(aviso = ''): void {
    this.aviso.set(aviso);
    this.estado.set('manual');
  }

  async digitar(): Promise<void> {
    await this.parar();
    this.irParaManual();
  }

  async alternarLanterna(): Promise<void> {
    try {
      if (this.platform.nativo) {
        await BarcodeScanner.toggleTorch();
      } else {
        const trilha = this.stream?.getVideoTracks()[0];
        await trilha?.applyConstraints({ advanced: [{ torch: !this.lanterna() } as MediaTrackConstraintSet] });
      }
      this.lanterna.update((v) => !v);
    } catch {
      this.lanternaDisponivel.set(false);
    }
  }

  private async lido(valor: string): Promise<void> {
    if (this.estado() !== 'camera') return;
    this.haptics.leve();
    await this.parar();
    this.codigo = valor;
    this.consultar();
  }

  consultar(): void {
    const codigo = this.codigo.trim();
    if (!codigo) return;
    this.estado.set('buscando');
    this.produtoService.leitura(codigo).subscribe({
      next: (p) => {
        this.produto.set(p);
        this.estado.set('encontrado');
      },
      error: (e: HttpErrorResponse) => {
        if (e.status === 404) {
          this.estado.set('nao-encontrado');
        } else {
          this.irParaManual(e.status === 0 ? 'Sem conexão para consultar o produto.' : 'Não foi possível consultar o código.');
        }
      }
    });
  }

  lerOutro(): void {
    this.codigo = '';
    this.aviso.set('');
    this.iniciar();
  }

  async entrada(): Promise<void> {
    const p = this.produto();
    await this.fechar();
    if (p) this.acoes.movimentar(p, 'ENTRADA');
  }

  async abrirProduto(): Promise<void> {
    const p = this.produto();
    await this.fechar();
    if (p) this.router.navigate(['/tabs/estoque/produto', p.id]);
  }

  async cadastrar(): Promise<void> {
    const codigo = this.codigo.trim();
    await this.fechar();
    const novo = await this.acoes.novoProduto(codigo);
    if (novo) this.router.navigate(['/tabs/estoque/produto', novo.id]);
  }

  async fechar(): Promise<void> {
    await this.parar();
    await this.modal.dismiss();
  }

  ngOnDestroy(): void {
    this.ativo = false;
    this.parar();
  }
}
