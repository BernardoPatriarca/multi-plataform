import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon, IonSpinner, IonSegment, IonSegmentButton, IonLabel, ModalController } from '@ionic/angular/standalone';
import { ExportacaoService } from '../../../core/services/exportacao.service';
import { FormatoExportacao, TipoExportacao } from '../../../core/services/relatorio.service';
import { PlatformService } from '../../../core/services/platform.service';
import { isoDe } from '../../../core/utils/formato';

type PeriodoExportacao = 'MES' | 'MES_ANTERIOR' | 'ANO' | 'PERSONALIZADO';

/** Exportar relatório: financeiro (por período) ou estoque (posição atual), em CSV ou PDF. */
@Component({
  selector: 'app-exportar',
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonIcon, IonSpinner, IonSegment, IonSegmentButton, IonLabel],
  templateUrl: './exportar.component.html',
  styleUrls: ['../movimentacao-sheet/movimentacao-sheet.component.scss']
})
export class ExportarComponent {
  @Input() tipo: TipoExportacao = 'financeiro';

  private modal = inject(ModalController);
  private exportacao = inject(ExportacaoService);
  platform = inject(PlatformService);

  periodo: PeriodoExportacao = 'MES';
  inicio = '';
  fim = '';
  gerando = signal<FormatoExportacao | null>(null);
  erro = signal('');

  readonly periodos: { value: PeriodoExportacao; label: string }[] = [
    { value: 'MES', label: 'Este mês' },
    { value: 'MES_ANTERIOR', label: 'Mês passado' },
    { value: 'ANO', label: 'Este ano' },
    { value: 'PERSONALIZADO', label: 'Escolher datas' }
  ];

  private intervalo(): { inicio: string; fim: string } | null {
    const hoje = new Date();
    switch (this.periodo) {
      case 'MES':
        return { inicio: isoDe(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fim: isoDe(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)) };
      case 'MES_ANTERIOR':
        return { inicio: isoDe(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1)), fim: isoDe(new Date(hoje.getFullYear(), hoje.getMonth(), 0)) };
      case 'ANO':
        return { inicio: `${hoje.getFullYear()}-01-01`, fim: `${hoje.getFullYear()}-12-31` };
      case 'PERSONALIZADO':
        return this.inicio && this.fim ? { inicio: this.inicio, fim: this.fim } : null;
    }
  }

  async gerar(formato: FormatoExportacao): Promise<void> {
    this.erro.set('');
    const intervalo = this.tipo === 'financeiro' ? this.intervalo() : null;
    if (this.tipo === 'financeiro' && !intervalo) {
      this.erro.set('Informe a data inicial e a final.');
      return;
    }
    if (intervalo && intervalo.inicio > intervalo.fim) {
      this.erro.set('A data inicial deve ser anterior à final.');
      return;
    }
    this.gerando.set(formato);
    try {
      await this.exportacao.exportar(formato, this.tipo, intervalo?.inicio, intervalo?.fim);
      this.modal.dismiss(null, 'done');
    } catch {
      this.erro.set('Não foi possível gerar o arquivo.');
    } finally {
      this.gerando.set(null);
    }
  }

  fechar(): void {
    this.modal.dismiss(null, 'cancel');
  }
}
