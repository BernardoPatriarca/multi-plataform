import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoriaValor } from '../../../../core/models/relatorio.model';

interface Segmento {
  categoria: string;
  valor: number;
  percentual: number;
  cor: string;
  dasharray: string;
  dashoffset: number;
}

const PALETA = ['#4f46e5', '#0e9384', '#7c3aed', '#0284c7', '#d97706', '#be185d', '#12a150', '#64748b'];

@Component({
  selector: 'app-categoria-donut',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './categoria-donut.component.html',
  styleUrls: ['./categoria-donut.component.scss']
})
export class CategoriaDonutComponent implements OnChanges {
  @Input({ required: true }) data: CategoriaValor[] = [];
  @Input() vazio = 'Sem dados no periodo.';

  readonly raio = 60;
  readonly circunferencia = 2 * Math.PI * this.raio;

  segmentos: Segmento[] = [];
  total = 0;

  ngOnChanges(): void {
    this.computar();
  }

  formatarMoeda(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  private computar(): void {
    this.total = this.data.reduce((soma, item) => soma + item.valor, 0);
    let acumulado = 0;

    this.segmentos = this.data
      .filter((item) => item.valor > 0)
      .map((item, index) => {
        const percentual = this.total > 0 ? item.valor / this.total : 0;
        const comprimento = percentual * this.circunferencia;
        const segmento: Segmento = {
          categoria: item.categoria,
          valor: item.valor,
          percentual: percentual * 100,
          cor: PALETA[index % PALETA.length],
          dasharray: `${comprimento} ${this.circunferencia - comprimento}`,
          dashoffset: -acumulado
        };
        acumulado += comprimento;
        return segmento;
      });
  }
}
