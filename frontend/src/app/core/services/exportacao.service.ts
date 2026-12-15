import { Injectable, inject } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { ToastController } from '@ionic/angular/standalone';
import { FormatoExportacao, RelatorioService, TipoExportacao } from './relatorio.service';
import { PlatformService } from './platform.service';

/**
 * Exporta CSV/PDF do backend. No navegador vira download; no APK o arquivo é salvo
 * no cache do app (Filesystem) e aberto na folha de compartilhamento (Share).
 */
@Injectable({ providedIn: 'root' })
export class ExportacaoService {
  private relatorioService = inject(RelatorioService);
  private platform = inject(PlatformService);
  private toast = inject(ToastController);

  async exportar(formato: FormatoExportacao, tipo: TipoExportacao, inicio?: string, fim?: string): Promise<void> {
    const resposta = await firstValueFrom(this.relatorioService.exportar(formato, tipo, inicio, fim));
    const blob = resposta.body;
    if (!blob) return;
    const nome = this.nomeArquivo(resposta) ?? `prumo-${tipo}.${formato}`;

    if (this.platform.nativo) {
      const arquivo = await Filesystem.writeFile({
        path: nome,
        data: await this.base64(blob),
        directory: Directory.Cache
      });
      await Share.share({ title: nome, files: [arquivo.uri], dialogTitle: 'Compartilhar relatório' });
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    const t = await this.toast.create({ message: `${nome} baixado.`, duration: 2500, position: 'bottom' });
    await t.present();
  }

  private nomeArquivo(resposta: HttpResponse<Blob>): string | null {
    const disposicao = resposta.headers.get('Content-Disposition') ?? '';
    const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(disposicao);
    if (utf8) return decodeURIComponent(utf8[1]);
    const simples = /filename="?([^";]+)"?/i.exec(disposicao);
    return simples ? simples[1] : null;
  }

  private base64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(String(leitor.result).split(',')[1] ?? '');
      leitor.onerror = () => reject(leitor.error);
      leitor.readAsDataURL(blob);
    });
  }
}
